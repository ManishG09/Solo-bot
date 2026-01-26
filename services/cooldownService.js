/**
 * Cooldown Service
 * Handles battle cooldowns and daily limits.
 */

const CONSTANTS = require('../utils/constants');

/**
 * Calculates cooldown minutes based on consecutive hunts.
 * 0: 45m, 1: 60m, 2: 75m, 3+: 90m
 */
const getCooldownMinutes = (count) => {
    const cooldowns = CONSTANTS.COOLDOWNS.HUNT;
    if (count < 0) return cooldowns[0];
    if (count >= cooldowns.length) return cooldowns[cooldowns.length - 1];
    return cooldowns[count];
};

/**
 * Checks if a hunter is on cooldown and returns status.
 * Also resets consecutive hunts if cooldown has expired.
 */
const getCooldownStatus = (hunter) => {
    if (hunter && hunter.cooldownUntil && hunter.cooldownUntil > new Date()) {
        const remainingMs = hunter.cooldownUntil - new Date();
        return {
            onCooldown: true,
            remainingMinutes: Math.ceil(remainingMs / 60000)
        };
    }

    // If cooldown has expired, reset consecutive hunts
    if (hunter && hunter.cooldownUntil && hunter.cooldownUntil <= new Date()) {
        hunter.consecutiveHunts = 0;
    }

    return { onCooldown: false };
};

/**
 * Checks if a user has reached their daily hunt limit.
 */
const checkDailyLimit = (dbUser) => {
    const limit = dbUser.isNewPlayer ? CONSTANTS.DAILY_LIMITS.HUNTS_NEW_PLAYER : CONSTANTS.DAILY_LIMITS.HUNTS_NORMAL;
    const used = dbUser.dailyHuntsUsed || 0;
    return {
        limitReached: used >= limit,
        count: used,
        limit: limit
    };
};

/**
 * Checks if daily reset is needed (new day has started).
 */
const needsDailyReset = (dbUser) => {
    if (!dbUser.lastDailyReset) return true;

    const lastReset = new Date(dbUser.lastDailyReset);
    const now = new Date();

    // Check if it's a new day (UTC)
    return lastReset.getUTCDate() !== now.getUTCDate() ||
        lastReset.getUTCMonth() !== now.getUTCMonth() ||
        lastReset.getUTCFullYear() !== now.getUTCFullYear();
};

/**
 * Performs daily reset on user data.
 */
const performDailyReset = (dbUser) => {
    dbUser.dailyHuntsUsed = 0;
    dbUser.lastDailyReset = new Date();

    // Check if new player status has expired
    if (dbUser.isNewPlayer && dbUser.newPlayerExpiresAt && new Date() > dbUser.newPlayerExpiresAt) {
        dbUser.isNewPlayer = false;
    }
};

module.exports = {
    getCooldownMinutes,
    getCooldownStatus,
    checkDailyLimit,
    needsDailyReset,
    performDailyReset
};
