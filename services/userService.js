const User = require('../models/User');
const Hunter = require('../models/Hunter');
const CONSTANTS = require('../utils/constants');

/**
 * User Service
 * Handles registration, onboarding, and profile management.
 */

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
        emoji: '👤'
    };
};

/**
 * Registers a new user with a starter hunter and gold.
 * @param {Object} discordUser - The Discord user object (id, username)
 * @returns {Promise<Object>} - The newly created user document
 */
const registerUser = async (discordUser) => {
    try {
        let user = await User.findOne({ userId: discordUser.id });

        if (user) {
            throw new Error('User already registered');
        }

        const starterTemplate = await rollHunter();

        user = new User({
            userId: discordUser.id,
            username: discordUser.username,
            level: 1,
            xp: 0,
            gold: CONSTANTS.REWARDS.STARTING_GOLD,
            totalWins: 0,
            totalLosses: 0,
            isNewPlayer: true,
            newPlayerExpiresAt: new Date(Date.now() + CONSTANTS.DAILY_LIMITS.NEW_PLAYER_DURATION),
            tutorialCompleted: false,
            activeHunterId: starterTemplate.hunterId,
            hunters: [{
                hunterId: starterTemplate.hunterId,
                name: starterTemplate.name,
                rarity: starterTemplate.rarity,
                type: starterTemplate.type,
                level: 1,
                xp: 0,
                maxHp: starterTemplate.baseHp,
                attack: starterTemplate.baseAtk,
                defense: starterTemplate.baseDef,
                speed: starterTemplate.baseSpeed,
                specialPower: starterTemplate.baseSpecialPower,
                specialAbility: starterTemplate.specialAbility ? { ...starterTemplate.specialAbility } : null,
                acquiredAt: new Date()
            }]
        });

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
 * @returns {Object} - The (possibly) updated hunter and levelUpCount
 */
const checkHunterLevelUp = (hunter) => {
    let levelUpCount = 0;
    const xpPerLevel = CONSTANTS.LEVELING.HUNTER_XP_PER_LEVEL;
    const gains = CONSTANTS.LEVELING.HUNTER_STAT_GAINS;

    while (hunter.xp >= hunter.level * xpPerLevel) {
        hunter.xp -= hunter.level * xpPerLevel;
        hunter.level += 1;
        levelUpCount += 1;

        // Apply stat bonuses
        hunter.maxHp += gains.HP;
        hunter.attack += gains.ATK;
        hunter.defense += gains.DEF;
        hunter.speed += gains.SPD;
        hunter.specialPower += gains.SP;
    }

    return { hunter, levelUpCount };
};

/**
 * Checks and handles player level-up.
 * @param {Object} dbUser - The user document
 * @returns {Object} - Updated user and levelUpCount
 */
const checkPlayerLevelUp = (dbUser) => {
    let levelUpCount = 0;
    const xpPerLevel = CONSTANTS.LEVELING.XP_PER_LEVEL;

    while (dbUser.xp >= dbUser.level * xpPerLevel) {
        dbUser.xp -= dbUser.level * xpPerLevel;
        dbUser.level += 1;
        levelUpCount += 1;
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
    checkHunterLevelUp,
    checkPlayerLevelUp,
    canAddHunter
};
