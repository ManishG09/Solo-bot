const User = require('../models/User');

/**
 * Validators and Middlewares
 */

/**
 * Checks if a user is registered and replies if they aren't.
 * @param {Object} ctx - The command context
 * @returns {Promise<boolean>} - True if registered, false otherwise
 */
const checkRegistration = async (ctx) => {
    const user = await User.findOne({ userId: ctx.userId });

    if (!user) {
        await ctx.reply({
            content: '❌ You haven\'t started your journey! Use /start or !start to begin.',
            ephemeral: true
        });
        return false;
    }

    ctx.dbUser = user; // Attach user to context for convenience
    return true;
};

/**
 * Checks if a user is registered in the database.
 * @param {string} userId - The Discord user ID
 * @returns {Promise<boolean>} - True if registered
 */
const isUserRegistered = async (userId) => {
    const user = await User.findOne({ userId });
    return !!user;
};

/**
 * Sanitizes user input to prevent injection attacks
 * @param {string} input - The input string to sanitize
 * @returns {string} - Sanitized string
 */
const sanitizeInput = (input) => {
    if (typeof input !== 'string') return '';

    // Remove any potential MongoDB operators
    return input.replace(/[${}]/g, '').trim();
};

/**
 * Validates a hunter ID
 * @param {string} hunterId - The hunter ID to validate
 * @returns {number|null} - Parsed hunter ID or null if invalid
 */
const validateHunterId = (hunterId) => {
    const parsed = parseInt(hunterId);
    if (isNaN(parsed) || parsed < 1) {
        return null;
    }
    return parsed;
};

/**
 * Validates a number is within range
 * @param {number} value - The value to check
 * @param {number} min - Minimum value
 * @param {number} max - Maximum value
 * @returns {boolean} - True if valid
 */
const isInRange = (value, min, max) => {
    return typeof value === 'number' && value >= min && value <= max;
};

/**
 * Rate limiting helper - checks if user is making too many requests
 * @param {string} userId - The user ID
 * @param {Map} rateLimitMap - Map to track requests
 * @param {number} maxRequests - Max requests allowed
 * @param {number} windowMs - Time window in milliseconds
 * @returns {boolean} - True if rate limit exceeded
 */
const isRateLimited = (userId, rateLimitMap, maxRequests = 5, windowMs = 60000) => {
    const now = Date.now();
    const userRequests = rateLimitMap.get(userId) || [];

    // Filter out old requests outside the window
    const recentRequests = userRequests.filter(timestamp => now - timestamp < windowMs);

    if (recentRequests.length >= maxRequests) {
        return true;
    }

    // Add current request
    recentRequests.push(now);
    rateLimitMap.set(userId, recentRequests);

    return false;
};

module.exports = {
    checkRegistration,
    isUserRegistered,
    sanitizeInput,
    validateHunterId,
    isInRange,
    isRateLimited
};
