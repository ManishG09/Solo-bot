/**
 * Gacha Service
 * Phase 1: Handles all gacha pull mechanics, pity system, and ascension
 */

const Hunter = require('../models/Hunter');
const CONSTANTS = require('../utils/constants');
const { generateInstanceId } = require('../utils/id');

/**
 * Calculate effective SR rate based on pity count (legacy helper)
 * @param {number} pityCount - Current pity count
 * @returns {number} - Effective SR rate
 */
const getEffectiveSRRate = (pityCount) => {
    return CONSTANTS.GACHA.RATES.SR;
};

/**
 * Roll for a rarity based on current pity
 * @param {Object} state - { pullsSinceSR, pullsSinceUR, pullsSinceMythic }
 * @returns {Object} - { rarity, stars, resetPity }
 */
const rollRarity = (state) => {
    const { RATES, PITY_SR, PITY_UR, PITY_MYTHIC } = CONSTANTS.GACHA;
    const pullsSinceSR = state.pullsSinceSR || 0;
    const pullsSinceUR = state.pullsSinceUR || 0;
    const pullsSinceMythic = state.pullsSinceMythic || 0;

    // Hard pity
    if (pullsSinceMythic >= PITY_MYTHIC - 1) return { rarity: 'MYTHIC', stars: 6, resetPity: true };
    if (pullsSinceUR >= PITY_UR - 1) return { rarity: 'UR', stars: 5, resetPity: true };
    if (pullsSinceSR >= PITY_SR - 1) return { rarity: 'SR', stars: 3, resetPity: true };

    const roll = Math.random();

    if (roll < RATES.MYTHIC) return { rarity: 'MYTHIC', stars: 6, resetPity: true };
    if (roll < RATES.MYTHIC + RATES.UR) return { rarity: 'UR', stars: 5, resetPity: true };
    if (roll < RATES.MYTHIC + RATES.UR + RATES.SSR) return { rarity: 'SSR', stars: 4, resetPity: false };
    if (roll < RATES.MYTHIC + RATES.UR + RATES.SSR + RATES.SR) return { rarity: 'SR', stars: 3, resetPity: false };
    if (roll < RATES.MYTHIC + RATES.UR + RATES.SSR + RATES.SR + RATES.R) return { rarity: 'R', stars: 2, resetPity: false };
    return { rarity: 'C', stars: 1, resetPity: false };
};

/**
 * Perform a single gacha pull
 * @param {Object} dbUser - User document
 * @returns {Object} - { hunter, isNew, isDuplicate, rarity }
 */
const singlePull = async (dbUser) => {
    // 1. Roll rarity with pity logic
    const { rarity, stars, resetPity } = rollRarity({
        pullsSinceSR: dbUser.pullsSinceSR || 0,
        pullsSinceUR: dbUser.pullsSinceUR || 0,
        pullsSinceMythic: dbUser.pullsSinceMythic || 0
    });

    // 2. Find a hunter of this rarity (case-sensitive mapping if needed)
    // Templates in DB should use canonical rarity codes (C/R/SR/SSR/UR/MYTHIC)
    const hunters = await Hunter.find({ rarity });

    if (hunters.length === 0) {
        // Fallback for safety during migration
        const fallbackRarity = rarity === 'SR' ? 'SSR' : rarity;
        const fallbackHunters = await Hunter.find({ rarity: fallbackRarity });

        if (fallbackHunters.length === 0) {
            const allHunters = await Hunter.find({});
            if (allHunters.length === 0) throw new Error('No hunters in database.');
            hunters.push(allHunters[Math.floor(Math.random() * allHunters.length)]);
        } else {
            hunters.push(...fallbackHunters);
        }
    }

    // 3. Pick a random hunter
    const hunterTemplate = hunters[Math.floor(Math.random() * hunters.length)];

    // 4. Duplicate Check
    const existingEntry = dbUser.hunters.find(h => h.hunterId === hunterTemplate.hunterId);
    const isNew = !existingEntry;

    // Count how many of this hunter the user already has
    const duplicateCount = dbUser.hunters.filter(h => h.hunterId === hunterTemplate.hunterId).length;

    // Always add as a new instance (unique ID)
    const instanceId = generateInstanceId();

    dbUser.hunters.push({
        hunterId: hunterTemplate.hunterId,
        instanceId: instanceId,
        name: hunterTemplate.name,
        rarity: rarity,
        type: hunterTemplate.type,
        level: 1,
        xp: 0,
        maxHp: hunterTemplate.baseHp,
        attack: hunterTemplate.baseAtk,
        defense: hunterTemplate.baseDef,
        speed: hunterTemplate.baseSpeed,
        specialPower: hunterTemplate.baseSpecialPower,
        specialAbility: hunterTemplate.specialAbility,
        stars: stars,
        ascension: 0,
        acquiredAt: new Date()
    });

    // 5. Update Pity Counter
    dbUser.pullsSinceMythic = (dbUser.pullsSinceMythic || 0) + 1;
    dbUser.pullsSinceUR = (dbUser.pullsSinceUR || 0) + 1;
    dbUser.pullsSinceSR = (dbUser.pullsSinceSR || 0) + 1;

    if (rarity === 'MYTHIC') {
        dbUser.pullsSinceMythic = 0;
        dbUser.pullsSinceUR = 0;
        dbUser.pullsSinceSR = 0;
    } else if (rarity === 'UR') {
        dbUser.pullsSinceUR = 0;
        dbUser.pullsSinceSR = 0;
    } else if (rarity === 'SR' || rarity === 'SSR') {
        dbUser.pullsSinceSR = 0;
    }

    return {
        hunter: hunterTemplate,
        isNew,
        duplicateCount: duplicateCount + 1, // +1 because we just added it
        rarity,
        stars,
        pullsSinceSR: dbUser.pullsSinceSR
    };
};

/**
 * Perform a multi-pull (10 pulls)
 * @param {Object} dbUser - User document
 * @returns {Array} - Array of pull results
 */
const multiPull = async (dbUser) => {
    const results = [];
    for (let i = 0; i < CONSTANTS.GACHA.MULTI_PULL_COUNT; i++) {
        results.push(await singlePull(dbUser));
    }
    return results;
};

/**
 * Check if user can afford a pull
 * @param {Object} dbUser - User document
 * @param {string} pullType - 'single' or 'multi'
 * @returns {Object} - { canAfford, cost, currency }
 */
const canAffordPull = (dbUser, pullType) => {
    const cost = pullType === 'multi'
        ? CONSTANTS.GACHA.MULTI_PULL_COST
        : CONSTANTS.GACHA.SINGLE_PULL_COST;

    return {
        canAfford: dbUser.essenceStones >= cost,
        cost,
        currency: 'Essence Stones'
    };
};

/**
 * Deduct pull cost from user
 * @param {Object} dbUser - User document
 * @param {string} pullType - 'single' or 'multi'
 */
const deductPullCost = (dbUser, pullType) => {
    const cost = pullType === 'multi'
        ? CONSTANTS.GACHA.MULTI_PULL_COST
        : CONSTANTS.GACHA.SINGLE_PULL_COST;

    dbUser.essenceStones -= cost;
};

/**
 * Get rarity color for embeds
 * @param {string} rarity - Hunter rarity
 * @returns {string} - Hex color code
 */
const getRarityColor = (rarity) => {
    const colors = {
        MYTHIC: '#E74C3C', // Red
        UR: '#8E44AD',     // Purple
        SSR: '#F1C40F',    // Gold
        SR: '#FFB347',     // Orange
        R: '#3498DB',      // Blue
        C: '#95A5A6'       // Gray
    };
    return colors[rarity] || colors.C;
};

/**
 * Get star display string
 * @param {number} stars - Number of stars
 * @returns {string} - Star emoji string
 */
const getStarsDisplay = (stars) => {
    return '*'.repeat(stars);
};

module.exports = {
    singlePull,
    multiPull,
    canAffordPull,
    deductPullCost,
    getRarityColor,
    getStarsDisplay,
    getEffectiveSRRate
};



