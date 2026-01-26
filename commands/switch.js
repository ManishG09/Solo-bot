const { SlashCommandBuilder } = require('discord.js');
const { createErrorEmbed } = require('../utils/embedBuilder');

module.exports = {
    name: 'switch',
    description: 'Change your active hunter',
    slashData: new SlashCommandBuilder()
        .setName('switch')
        .setDescription('Change your active hunter')
        .addStringOption(option =>
            option.setName('id')
                .setDescription('The ID of the hunter to switch to')
                .setRequired(true)),

    async execute(ctx) {
        const { dbUser, isInteraction, input, args, reply } = ctx;

        // 1. Get Target Hunter ID
        const targetId = isInteraction ? input.options.getString('id') : args[0];
        if (!targetId) {
            return reply({ embeds: [createErrorEmbed('Please provide the Hunter ID. Use `/hunters` to see IDs.')], ephemeral: true });
        }

        // 2. Cooldown Check (10 mins)
        const now = new Date();
        if (dbUser.lastSwitchAt) {
            const diffMs = now - dbUser.lastSwitchAt;
            const diffMins = Math.floor(diffMs / 60000);

            if (diffMins < 10) {
                return reply({
                    embeds: [createErrorEmbed(`⏳ Switch cooldown! Please wait **${10 - diffMins} minutes** before switching again.`)],
                    ephemeral: true
                });
            }
        }

        // 3. Ownership Verification
        const newHunter = dbUser.hunters.find(h => h.hunterId === targetId);
        if (!newHunter) {
            return reply({ embeds: [createErrorEmbed('You don\'t own a hunter with that ID!')], ephemeral: true });
        }

        if (dbUser.activeHunterId === targetId) {
            return reply({ content: `✅ **${newHunter.name}** is already your active hunter!`, ephemeral: true });
        }

        // 4. Update and Reset
        dbUser.activeHunterId = targetId;
        dbUser.lastSwitchAt = now;
        dbUser.consecutiveHuntsCount = 0; // Reset consecutive hunts on switch

        await dbUser.save();

        await reply({
            content: `🔄 Switched to **${newHunter.name}** (Lvl ${newHunter.level})! Your consecutive hunts counter has been reset.`
        });
    }
};
