const User = require('../models/User');

/**
 * Validators and Middlewares
 */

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
    isUserRegistered
};
