const { SlashCommandBuilder } = require('discord.js');
const User = require('../models/User');
const { createProfileEmbed, createErrorEmbed } = require('../utils/embedBuilder');
const config = require('../config');

module.exports = {
    name: 'admin',
    description: 'Administrative tools (Owner only)',
    slashData: new SlashCommandBuilder()
        .setName('admin')
        .setDescription('Administrative tools (Owner only)')
        .addSubcommand(sub =>
            sub.setName('reset')
                .setDescription('Reset hunt cooldowns and daily limits for a user')
                .addUserOption(opt => opt.setName('target').setDescription('The user to reset (Default: self)'))
        ),

    async execute(ctx) {
        const { userId, reply, input, isInteraction, args } = ctx;

        // 1. Owner Check
        if (userId !== config.botOwnerId) {
            return reply({
                content: '🚫 **Access Denied**: This command is restricted to the bot owner.',
                ephemeral: true
            });
        }

        const subcommand = isInteraction ? input.options.getSubcommand() : args[0];

        if (subcommand === 'reset') {
            let targetId = userId;
            if (isInteraction) {
                const targetUser = input.options.getUser('target');
                if (targetUser) targetId = targetUser.id;
            } else if (args[1]) {
                targetId = args[1].replace(/[<@!>]/g, '');
            }

            try {
                const targetDoc = await User.findOne({ userId: targetId });
                if (!targetDoc) {
                    return reply({ content: `❌ User with ID \`${targetId}\` not found in database.`, ephemeral: true });
                }

                // Reset logic
                targetDoc.dailyHuntsUsed = 0;
                targetDoc.stamina = 100; // Refill stamina for testing

                if (targetDoc.hunters && targetDoc.hunters.length > 0) {
                    targetDoc.hunters.forEach(h => {
                        h.cooldownUntil = new Date(0); // Set to past
                        h.consecutiveHunts = 0;
                    });
                }

                await targetDoc.save();

                return reply({
                    content: `✅ **Success**: All hunt cooldowns and daily limits for <@${targetId}> have been reset.`,
                    ephemeral: true
                });

            } catch (error) {
                console.error('Admin Reset Error:', error);
                return reply({ content: '⚠️ An error occurred during the reset process.', ephemeral: true });
            }
        } else {
            return reply({ content: '❓ Unknown admin subcommand. Use `/admin reset`.', ephemeral: true });
        }
    }
};
