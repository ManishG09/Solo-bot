const { SlashCommandBuilder } = require('discord.js');
const { registerUser } = require('../services/userService');
const { createWelcomeEmbed, createErrorEmbed } = require('../utils/embedBuilder');
const User = require('../models/User');

module.exports = {
    name: 'start',
    description: 'Begin your journey as a Hunter!',
    slashData: new SlashCommandBuilder()
        .setName('start')
        .setDescription('Begin your journey as a Hunter!'),

    async execute(ctx) {
        const { userId, user, reply } = ctx;

        try {
            // Check if user exists
            const existingUser = await User.findOne({ userId });

            if (existingUser) {
                return reply({
                    embeds: [createErrorEmbed('You have already started your journey!')],
                    ephemeral: true
                });
            }

            // Start journey logic
            const dbUser = await registerUser(user);
            const starter = dbUser.hunters[0];

            // Build and send Welcome Message
            const welcomeEmbed = createWelcomeEmbed(user, starter);
            await reply({ embeds: [welcomeEmbed] });

        } catch (error) {
            console.error('Error in /start command:', error);

            const errorMessage = error.message === 'User already registered'
                ? 'You have already started your journey!'
                : 'An error occurred while starting your journey. Please try again later.';

            await reply({
                embeds: [createErrorEmbed(errorMessage)],
                ephemeral: true
            });
        }
    }
};
