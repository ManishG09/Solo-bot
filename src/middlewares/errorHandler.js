const logger = require('../utils/logger');
const { MessageFlags } = require('discord.js');

const handleCommandError = async (error, ctx, commandName = 'unknown') => {
    const isInteraction = ctx?.isInteraction;

    logger.error('[Command] %s error: %s', commandName, error?.stack || error);

    const errorMsg = '? There was an error while executing this command!';

    try {
        if (isInteraction) {
            if (ctx.input?.replied || ctx.input?.deferred) {
                await ctx.input.followUp({ content: errorMsg, flags: [MessageFlags.Ephemeral] });
            } else {
                await ctx.input.reply({ content: errorMsg, flags: [MessageFlags.Ephemeral] });
            }
        } else if (ctx?.input?.reply) {
            await ctx.input.reply(errorMsg);
        }
    } catch (msgError) {
        // Ignore if interaction/message is no longer available
        if (msgError?.code !== 10008 && msgError?.code !== 10062) {
            logger.warn('[Command] Failed to send error msg: %s', msgError?.message || msgError);
        }
    }
};

module.exports = {
    handleCommandError
};
