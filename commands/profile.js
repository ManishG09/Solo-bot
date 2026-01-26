const { SlashCommandBuilder } = require('discord.js');
const { createProfileEmbed, createErrorEmbed } = require('../utils/embedBuilder');
const User = require('../models/User');

module.exports = {
    name: 'profile',
    description: 'View player stats and hunters',
    slashData: new SlashCommandBuilder()
        .setName('profile')
        .setDescription('View player stats and hunters')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to view')
                .setRequired(false)),

    async execute(ctx) {
        const { userId, user, isInteraction, input, args, reply } = ctx;

        let targetId = userId;
        let targetDiscordUser = user;

        // Determine target (Universal: check arguments for mention or interaction option)
        if (isInteraction) {
            const optionUser = input.options.getUser('user');
            if (optionUser) {
                targetId = optionUser.id;
                targetDiscordUser = optionUser;
            }
        } else if (args.length > 0) {
            const mention = args[0].replace(/[<@!>]/g, '');
            if (mention && mention.length >= 17) {
                targetId = mention;
                // Prefix commands don't automatically cache the target user object, 
                // but for profile display we need the tag/avatar. 
                // We attempt to fetch or use generic name if unavailable.
                try {
                    // If the bot has the user in cache
                    const fetchedUser = input.client.users.cache.get(targetId);
                    if (fetchedUser) targetDiscordUser = fetchedUser;
                } catch (e) { }
            }
        }

        try {
            const dbUser = await User.findOne({ userId: targetId });

            if (!dbUser) {
                const errorMsg = targetId === userId
                    ? 'You haven\'t started your journey! Use /start or !start to begin.'
                    : 'This user hasn\'t started their journey yet.';
                return reply({ embeds: [createErrorEmbed(errorMsg)], ephemeral: true });
            }

            const activeHunter = dbUser.hunters.find(h => h.hunterId === dbUser.activeHunterId) || dbUser.hunters[0];

            const profileEmbed = createProfileEmbed(dbUser, activeHunter, targetDiscordUser);
            await reply({ embeds: [profileEmbed] });

        } catch (error) {
            console.error('Error in /profile command:', error);
            await reply({
                embeds: [createErrorEmbed('An error occurred while fetching the profile.')],
                ephemeral: true
            });
        }
    }
};
