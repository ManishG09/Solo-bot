const Hunter = require('../models/Hunter');

/**
 * Reward Service
 * Handles pack opening and collection logic.
 */

const RARITY_WEIGHTS = {
    basic: { 'Common': 0.70, 'Rare': 0.25, 'Epic': 0.05 },
    premium: { 'Common': 0.50, 'Rare': 0.40, 'Epic': 0.10 }
};

/**
 * Rolls for a hunter based on pack type.
 * @param {string} packType - 'basic' or 'premium'
 * @returns {Promise<Object>} - The rolled hunter data
 */
const rollHunterForPack = async (packType) => {
    const weights = RARITY_WEIGHTS[packType] || RARITY_WEIGHTS.basic;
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
        // 15-70 gold (scales with level: approx 15 + level * 5)
        const baseGold = 15;
        const gold = Math.floor(baseGold + (monsterLevel * 5) + (Math.random() * 10));
        const xp = 20 + (monsterLevel * 10);
        return { gold, xp };
    } else {
        // Consolation prize
        return { gold: 5, xp: 5 };
    }
};

module.exports = {
    rollHunterForPack,
    formatHunterInstance,
    calculateBattleRewards
};
