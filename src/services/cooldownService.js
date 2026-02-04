/**
 * Cooldown Service
 * Handles hunt cooldowns - 20 hunts, then 60 min cooldown.
 */

const CONSTANTS = require('../utils/constants');

/**
 * Checks if a USER is on cooldown and returns status.
 */
const getCooldownStatus = (dbUser) => {
    // Check if on active cooldown
    if (dbUser && dbUser.cooldownUntil && dbUser.cooldownUntil > new Date()) {
        const remainingMs = dbUser.cooldownUntil - new Date();
        return {
            onCooldown: true,
            remainingMinutes: Math.ceil(remainingMs / 60000),
            huntsRemaining: 0
        };
    }

    // If cooldown expired, reset hunts used
    if (dbUser && dbUser.cooldownUntil && dbUser.cooldownUntil <= new Date()) {
        dbUser.huntsUsed = 0;
        dbUser.cooldownUntil = null;
    }

    const huntsUsed = dbUser.huntsUsed || 0;
    const maxHunts = CONSTANTS.COOLDOWNS.HUNTS_PER_COOLDOWN;

    return {
        onCooldown: false,
        huntsRemaining: maxHunts - huntsUsed
    };
};

/**
 * Uses a hunt and applies cooldown if limit reached
 */
const useHunt = (dbUser) => {
    const huntsUsed = (dbUser.huntsUsed || 0) + 1;
    const maxHunts = CONSTANTS.COOLDOWNS.HUNTS_PER_COOLDOWN;

    dbUser.huntsUsed = huntsUsed;

    // If reached limit, apply cooldown
    if (huntsUsed >= maxHunts) {
        const cooldownMins = CONSTANTS.COOLDOWNS.HUNT_COOLDOWN;
        dbUser.cooldownUntil = new Date(Date.now() + cooldownMins * 60000);
    }

    return {
        huntsUsed,
        maxHunts,
        cooldownApplied: huntsUsed >= maxHunts
    };
};

/**
 * Resets hunt cooldown (for dev command)
 */
const resetCooldown = (dbUser) => {
    dbUser.huntsUsed = 0;
    dbUser.cooldownUntil = null;
};

module.exports = {
    getCooldownStatus,
    useHunt,
    resetCooldown
};

