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

module.exports = {
    checkRegistration,
    isUserRegistered
};
