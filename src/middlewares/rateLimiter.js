const { isRateLimited } = require('../utils/validators');

const createRateLimiter = (options = {}) => {
    const {
        maxRequests = 8,
        windowMs = 10000,
        allowCommands = ['start', 'help']
    } = options;

    const rateLimitMap = new Map();

    const check = async (ctx, commandName) => {
        if (allowCommands.includes(commandName)) return false;

        const isLimited = isRateLimited(ctx.userId, rateLimitMap, maxRequests, windowMs);
        if (!isLimited) return false;

        await ctx.reply({
            content: '?? You are doing that too quickly. Please wait a moment and try again.',
            ephemeral: true
        });

        return true;
    };

    return { check };
};

module.exports = { createRateLimiter };
