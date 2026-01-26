/**
 * Cooldown Service
 * Handles battle cooldowns and daily limits.
 */

/**
 * Calculates cooldown minutes based on consecutive hunts.
 * 0: 45m, 1: 60m, 2: 75m, 3+: 90m
 */
const getCooldownMinutes = (count) => {
    if (count === 0) return 45;
    if (count === 1) return 60;
    if (count === 2) return 75;
    return 90;
};

/**
 * Checks if a user is currently on cooldown.
 */
const getCooldownStatus = (dbUser) => {
    if (dbUser.cooldownUntil && dbUser.cooldownUntil > new Date()) {
        const remainingMs = dbUser.cooldownUntil - new Date();
        return {
            onCooldown: true,
            remainingMinutes: Math.ceil(remainingMs / 60000)
        };
    }
    return { onCooldown: false };
};

/**
 * Checks if a user has reached their daily hunt limit.
 */
const checkDailyLimit = (dbUser) => {
    const limit = dbUser.isNewPlayer ? 20 : 10;
    return {
        limitReached: dbUser.dailyHuntsCount >= limit,
        count: dbUser.dailyHuntsCount,
        limit: limit
    };
};

module.exports = {
    getCooldownMinutes,
    getCooldownStatus,
    checkDailyLimit
};
