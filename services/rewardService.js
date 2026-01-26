const Hunter = require('../models/Hunter');
const CONSTANTS = require('../utils/constants');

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
        name: template.name,
        rarity: template.rarity,
        type: template.type,
        emoji: template.emoji,
        level: 1,
        xp: 0,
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
 * @param {number} monsterLevel 
 * @param {string} result - 'win' or 'loss'
 */
const calculateBattleRewards = (monsterLevel, result) => {
    if (result === 'win') {
        const gold = Math.floor(
            CONSTANTS.REWARDS.WIN_BASE_GOLD +
            (monsterLevel * CONSTANTS.REWARDS.WIN_GOLD_PER_LEVEL) +
            (Math.random() * 10)
        );
        const xp = CONSTANTS.REWARDS.WIN_BASE_XP + (monsterLevel * CONSTANTS.REWARDS.WIN_XP_PER_LEVEL);
        return { gold, xp };
    } else {
        // Consolation prize
        return {
            gold: CONSTANTS.REWARDS.LOSS_GOLD,
            xp: CONSTANTS.REWARDS.LOSS_XP
        };
    }
};

module.exports = {
    rollHunterForPack,
    formatHunterInstance,
    calculateBattleRewards
};
