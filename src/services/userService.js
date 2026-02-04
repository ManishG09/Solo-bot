const User = require('../models/User');
const Hunter = require('../models/Hunter');
const CONSTANTS = require('../utils/constants');
const { syncHunterStats } = require('./battleService');
const statCalculator = require('../utils/statCalculator');
const { generateInstanceId } = require('../utils/id');

/**
 * User Service
 * Handles registration, onboarding, and profile management.
 */

/**
 * Get starter hunter for a class.
 * @param {string} jobClass - Selected class
 * @returns {Promise<Object>} - Starter hunter template
 */
const getStarterHunterForClass = async (jobClass) => {
    const starterIds = {
        Mage: 1001,
        Assassin: 1002,
        Tank: 1003,
        Fighter: 1004
    };

    const hunterId = starterIds[jobClass] || starterIds.Fighter;

    try {
        const hunter = await Hunter.findOne({ hunterId });
        if (hunter) return hunter;
    } catch (error) {
        console.warn('Could not load starter hunter from DB');
    }

    return {
        hunterId,
        name: `Starter ${jobClass}`,
        rarity: 'SR',
        type: 'Light',
        jobClass,
        baseHp: 100,
        baseAtk: 15,
        baseDef: 10,
        baseSpeed: 15,
        baseSpecialPower: 20,
        emoji: '????'
    };
};

/**
 * Rolls a random hunter based on rarity weights.
 * Common: 70%, Rare: 25%, Epic: 5%
 * @returns {Promise<Object>} - A random hunter template
 */
const rollHunter = async (customWeights = null) => {
    const weights = customWeights || CONSTANTS.RARITY_WEIGHTS.BASIC;
    const rand = Math.random();

    let rolledRarity = 'Common';
    if (rand < weights.Epic) {
        rolledRarity = 'Epic';
    } else if (rand < weights.Epic + weights.Rare) {
        rolledRarity = 'Rare';
    }

    try {
        const templates = await Hunter.find({ rarity: rolledRarity });
        if (templates && templates.length > 0) {
            return templates[Math.floor(Math.random() * templates.length)];
        }
    } catch (error) {
        console.warn('DB not connected, using placeholder for hunter roll.');
    }

    // Fallback placeholder data if DB is unavailable
    return {
        hunterId: 1,
        name: `Starter ${rolledRarity}`,
        rarity: rolledRarity,
        type: 'Nature',
        baseHp: 100,
        baseAtk: 15,
        baseDef: 5,
        baseSpeed: 15,
        baseSpecialPower: 20,
        emoji: '????'
    };
};

/**
 * Registers a new user with a starter hunter and gold.
 * @param {Object} discordUser - The Discord user object (id, username)
 * @param {string} jobClass - Selected class (Mage/Assassin/Tank/Fighter)
 * @returns {Promise<Object>} - The newly created user document
 */
const registerUser = async (discordUser, jobClass = 'Fighter') => {
    try {
        let user = await User.findOne({ userId: discordUser.id });

        if (user) {
            throw new Error('User already registered');
        }

        const starterTemplate = await getStarterHunterForClass(jobClass);

        user = new User({
            userId: discordUser.id,
            username: discordUser.username,
            level: 1,
            xp: 0,
            gold: CONSTANTS.REWARDS.STARTING_GOLD,
            rank: 'F',
            associationRank: 'F',
            hunterClass: jobClass,
            totalWins: 0,
            totalLosses: 0,
            isNewPlayer: true,
            newPlayerExpiresAt: new Date(Date.now() + CONSTANTS.DAILY_LIMITS.NEW_PLAYER_DURATION),
            tutorialCompleted: false,
            activeHunterId: starterTemplate.hunterId,
            hunters: [{
                hunterId: starterTemplate.hunterId,
                instanceId: generateInstanceId(),
                name: starterTemplate.name,
                rarity: starterTemplate.rarity,
                type: starterTemplate.type,
                jobClass: starterTemplate.jobClass || jobClass,
                level: 1,
                xp: 0,
                // Core Attributes (New)
                str: starterTemplate.str || 10,
                vit: starterTemplate.vit || 10,
                agi: starterTemplate.agi || 10,
                int: starterTemplate.int || 10,
                per: starterTemplate.per || 10,
                // Combat stats are calculated on-the-fly in battleService
                maxHp: starterTemplate.baseHp,
                attack: starterTemplate.baseAtk,
                defense: starterTemplate.baseDef,
                speed: starterTemplate.baseSpeed,
                specialPower: starterTemplate.baseSpecialPower,
                specialAbility: starterTemplate.specialAbility ? { ...starterTemplate.specialAbility } : null,
                acquiredAt: new Date()
            }]
        });

        // 3. Sync stats based on attributes (Antigravity Core)
        syncHunterStats(user.hunters[0]);

        if (User.db.readyState === 1) {
            await user.save();
        } else {
            console.warn('DB not connected, skipping user save in registerUser.');
        }

        return user;
    } catch (error) {
        console.error('Error in registerUser:', error);
        throw error;
    }
};

/**
 * Checks and handles hunter level-up.
 * @param {Object} hunter - The hunter subdocument
 * @param {number} playerLevel - The current level of the player
 * @returns {Object} - The (possibly) updated hunter and levelUpCount
 */
const checkHunterLevelUp = (hunter, playerLevel) => {
    let levelUpCount = 0;
    const xpPerLevel = CONSTANTS.LEVELING.HUNTER_XP_PER_LEVEL;

    while (hunter.level < playerLevel && hunter.xp >= hunter.level * xpPerLevel) {
        hunter.xp -= hunter.level * xpPerLevel;
        hunter.level += 1;
        levelUpCount += 1;

        // Apply class-based attribute growth using centralized calculator
        statCalculator.applyClassGrowth(hunter, hunter.jobClass || 'Fighter', 1);
    }

    // Always sync stats after potential attribute changes
    syncHunterStats(hunter);

    return { hunter, levelUpCount };
};

/**
 * Stamina System Helpers
 */
const getMaxStamina = (level) => {
    return CONSTANTS.STAMINA.BASE_MAX + (level * CONSTANTS.STAMINA.PER_LEVEL);
};

const updateStamina = (dbUser) => {
    const now = new Date();
    const lastUpdate = dbUser.lastStaminaUpdate || now;
    const diffMs = now - lastUpdate;
    const regenIntervalMs = CONSTANTS.STAMINA.REGEN_MINUTES * 60 * 1000;

    const maxStamina = getMaxStamina(dbUser.level);

    // Safety: Initialize if missing
    if (dbUser.stamina === undefined || dbUser.stamina === null) {
        dbUser.stamina = maxStamina;
        dbUser.lastStaminaUpdate = now;
    }

    if (diffMs >= regenIntervalMs && dbUser.stamina < maxStamina) {
        const ticks = Math.floor(diffMs / regenIntervalMs);
        dbUser.stamina = Math.min(maxStamina, dbUser.stamina + ticks);
        dbUser.lastStaminaUpdate = new Date(lastUpdate.getTime() + (ticks * regenIntervalMs));
    }

    // Return time remaining for next tick
    const nextTickIn = regenIntervalMs - (now - dbUser.lastStaminaUpdate);
    return {
        current: dbUser.stamina,
        max: maxStamina,
        nextTickMs: dbUser.stamina < maxStamina ? nextTickIn : 0
    };
};

const getRequiredXP = (level) => {
    return Math.floor(CONSTANTS.LEVELING.BASE_XP * Math.pow(CONSTANTS.LEVELING.GROWTH_FACTOR, level - 1));
};

/**
 * Checks and handles player level-up.
 */
const checkPlayerLevelUp = (dbUser, xpGained = 0) => {
    let levelUpCount = 0;
    const cap = CONSTANTS.PROGRESSION.CURRENT_LEVEL_CAP || 30;

    if (dbUser.level >= cap) {
        dbUser.bankedXp = (dbUser.bankedXp || 0) + xpGained;
        return { dbUser, levelUpCount: 0, capped: true };
    }

    dbUser.xp += xpGained;

    while (dbUser.xp >= getRequiredXP(dbUser.level)) {
        if (dbUser.level >= cap) {
            dbUser.bankedXp = (dbUser.bankedXp || 0) + dbUser.xp;
            dbUser.xp = 0;
            break;
        }

        dbUser.xp -= getRequiredXP(dbUser.level);
        dbUser.level += 1;
        levelUpCount += 1;

        // Grant attribute points (Antigravity Core)
        dbUser.attributePoints = (dbUser.attributePoints || 0) + 5;

        // Restore Stamina on Level Up
        const maxStamina = getMaxStamina(dbUser.level);
        dbUser.stamina = Math.max(dbUser.stamina || 0, maxStamina);
        dbUser.lastStaminaUpdate = new Date();
    }

    return { dbUser, levelUpCount };
};

/**
 * Checks if user can add more hunters to collection.
 * @param {Object} dbUser - The user document
 * @returns {boolean} - True if can add more hunters
 */
const canAddHunter = (dbUser) => {
    return dbUser.hunters.length < CONSTANTS.COLLECTION.MAX_HUNTERS;
};

module.exports = {
    registerUser,
    rollHunter,
    getStarterHunterForClass,
    checkHunterLevelUp,
    checkPlayerLevelUp,
    canAddHunter,
    updateStamina,
    getMaxStamina,
    getRequiredXP
};


