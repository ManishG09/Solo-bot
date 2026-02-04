const Hunter = require('../models/Hunter');
const CONSTANTS = require('../utils/constants');
const { generateItem } = require('./itemService');
const { generateInstanceId } = require('../utils/id');

/**
 * Reward Service
 * Handles pack opening and collection logic.
 */

/**
 * Rolls for a hunter based on pack type.
 * @param {string} packType - 'basic' or 'premium'
 * @returns {Promise<Object>} - The rolled hunter data
 */
const rollHunterForPack = async (packType) => {
    const weights = packType === 'premium'
        ? CONSTANTS.RARITY_WEIGHTS.PREMIUM
        : CONSTANTS.RARITY_WEIGHTS.BASIC;
    const rand = Math.random();

    let rolledRarity = 'Common';
    if (rand < weights.Epic) {
        rolledRarity = 'Epic';
    } else if (rand < weights.Epic + weights.Rare) {
        rolledRarity = 'Rare';
    }

    const templates = await Hunter.find({ rarity: rolledRarity });
    if (!templates || templates.length === 0) {
        // Fallback if no templates exist for that rarity
        return await Hunter.findOne({ rarity: 'Common' });
    }

    return templates[Math.floor(Math.random() * templates.length)];
};

/**
 * Formats a template into a user's hunter instance.
 */
const formatHunterInstance = (template) => {
    return {
        hunterId: template.hunterId,
        instanceId: generateInstanceId(),
        name: template.name,
        rarity: template.rarity,
        type: template.type,
        jobClass: template.jobClass || 'Fighter',
        emoji: template.emoji,
        level: 1,
        xp: 0,
        // Core Attributes (New)
        str: template.str || 10,
        vit: template.vit || 10,
        agi: template.agi || 10,
        int: template.int || 10,
        per: template.per || 10,
        // Derived stats for display
        maxHp: template.baseHp,
        attack: template.baseAtk,
        defense: template.baseDef,
        speed: template.baseSpeed,
        specialPower: template.baseSpecialPower,
        specialAbility: template.specialAbility,
        acquiredAt: new Date()
    };
};

/**
 * Calculates rewards for a battle.
 * @param {number} loc - Location number/index
 * @param {number} floor - Floor number
 * @param {boolean} isWin 
 * @param {number} clanBoost 
 * @param {number} familiarity 
 */
const calculateBattleRewards = (loc = 1, floor = 1, isWin = true, clanBoost = 0, familiarity = 0) => {
    if (isWin) {
        // gold = (140 + 2 * loc + floor) * (clan_boost + familiarity) * rng(0.9 - 1.1)
        const base = (140 + (2 * loc) + floor);
        const boost = (1 + clanBoost + familiarity);
        const rng = (Math.random() * 0.2) + 0.9; // 0.9 to 1.1

        const gold = Math.floor(base * boost * rng);
        // XP scaling (v1.3.1 Balanced)
        // From ~50 XP at level 1 to higher as levels/floors increase
        const xp = Math.floor((30 + (loc * 15) + (floor * 5)) * (isWin ? 1 : 0.2));

        return { gold, xp };
    } else {
        return {
            gold: Math.floor(CONSTANTS.REWARDS.LOSS_GOLD || 20),
            xp: Math.floor(CONSTANTS.REWARDS.LOSS_XP || 10)
        };
    }
};

/**
 * Rolls for an item drop based on activity type and rank.
 * @param {string} source - 'hunt' or 'gate'
 * @param {string} rank - 'E', 'D', 'C', 'B', 'A', 'S' (for gates) or loc (for hunts)
 */
const rollItemDrop = (source, rank = 'E') => {
    const chance = source === 'hunt' ? CONSTANTS.ITEMS.DROP_CHANCE.HUNT : CONSTANTS.ITEMS.DROP_CHANCE.GATE;
    if (Math.random() > chance) return null;

    let pool = [];
    if (source === 'hunt') {
        pool = ['Common', 'Rare'];
    } else {
        // Gate Logic
        if (['E', 'D', 'C'].includes(rank)) pool = ['Common', 'Rare'];
        else if (['B', 'A'].includes(rank)) pool = ['Rare', 'SR'];
        else if (rank === 'S') pool = ['SR', 'SSR'];
        else pool = ['Common'];
    }

    const rarity = pool[Math.floor(Math.random() * pool.length)];
    const type = CONSTANTS.ITEMS.TYPES[Math.floor(Math.random() * CONSTANTS.ITEMS.TYPES.length)];

    return generateItem(rarity, type);
};

/**
 * Get shadow fragment reward for gacha pulls.
 * @param {string} pullType - 'single' or 'multi'
 * @returns {number}
 */
const getShadowFragmentReward = (pullType) => {
    const range = pullType === 'multi'
        ? CONSTANTS.FRAGMENT_REWARDS.MULTI_PULL
        : CONSTANTS.FRAGMENT_REWARDS.SINGLE_PULL;

    return Math.floor(Math.random() * (range.max - range.min + 1)) + range.min;
};

module.exports = {
    rollHunterForPack,
    formatHunterInstance,
    calculateBattleRewards,
    rollItemDrop,
    getShadowFragmentReward
};


