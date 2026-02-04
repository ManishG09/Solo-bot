const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { registerUser } = require('../services/userService');
const { createSummonsEmbed, createDeclineEmbed, createErrorEmbed, createSkipConfirmEmbed } = require('../utils/embedBuilder');
const { skipTutorial, STEPS } = require('../services/tutorialService');
const User = require('../models/User');
const CONSTANTS = require('../utils/constants');

module.exports = {
    name: 'start',
    description: 'Begin your journey as a Hunter!',
    slashData: new SlashCommandBuilder()
        .setName('start')
        .setDescription('Begin your journey as a Hunter!'),

    async execute(ctx) {
        const { userId, user, reply, interaction } = ctx;

        try {
            // Check if user exists
            const existingUser = await User.findOne({ userId });

            if (existingUser) {
                // Check if user is mid-tutorial
                if (!existingUser.tutorialCompleted && existingUser.tutorialStep !== STEPS.START) {
                    return reply({
                        embeds: [createErrorEmbed('You\'re currently in the middle of the tutorial! Use the buttons to continue, or wait for a new message.')],
                        ephemeral: true
                    });
                }

                if (existingUser.tutorialCompleted) {
                    return reply({
                        embeds: [createErrorEmbed('You have already started your journey! Use `/profile` to view your stats.')],
                        ephemeral: true
                    });
                }
            }

            // Register new user (creates basic shell)
            const dbUser = existingUser || await registerUser(user);

            // Set tutorial start time
            if (!dbUser.tutorialStartedAt) {
                dbUser.tutorialStartedAt = new Date();
                await dbUser.save();
            }

            // Create Step 1: The Summons
            const summonsEmbed = createSummonsEmbed();

            // Create buttons
            const buttons = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('tutorial_go_association')
                        .setLabel('🏛️ GO TO ASSOCIATION')
                        .setStyle(ButtonStyle.Primary),
                    new ButtonBuilder()
                        .setCustomId('tutorial_decline')
                        .setLabel('❌ Decline')
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setCustomId('tutorial_skip')
                        .setLabel('⏭️ Skip Tutorial')
                        .setStyle(ButtonStyle.Danger)
                );

            await reply({
                embeds: [summonsEmbed],
                components: [buttons]
            });

        } catch (error) {
            console.error('Error in /start command:', error);

            await reply({
                embeds: [createErrorEmbed('An error occurred while starting your journey. Please try again later.')],
                ephemeral: true
            });
        }
    },

    // Handle button interactions for Step 1
    async handleButton(interaction, customId, dbUser) {
        try {
            if (customId === 'tutorial_decline') {
                // Show "cannot refuse" message
                const declineEmbed = createDeclineEmbed();
                const goButton = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('tutorial_go_association')
                            .setLabel('🏛️ GO TO ASSOCIATION')
                            .setStyle(ButtonStyle.Primary)
                    );

                await interaction.update({
                    embeds: [declineEmbed],
                    components: [goButton]
                });
                return;
            }

            if (customId === 'tutorial_skip') {
                // Show skip confirmation
                const skipEmbed = createSkipConfirmEmbed();
                const confirmButtons = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('tutorial_skip_confirm')
                            .setLabel('✅ Skip & Start Playing')
                            .setStyle(ButtonStyle.Danger),
                        new ButtonBuilder()
                            .setCustomId('tutorial_go_association')
                            .setLabel('❌ Do Tutorial')
                            .setStyle(ButtonStyle.Secondary)
                    );

                await interaction.update({
                    embeds: [skipEmbed],
                    components: [confirmButtons]
                });
                return;
            }

            if (customId === 'tutorial_skip_confirm') {
                // Skip tutorial and award starter pack
                await skipTutorial(dbUser);

                const starter = dbUser.hunters[0];
                const { createWelcomeEmbed } = require('../utils/embedBuilder');
                const welcomeEmbed = createWelcomeEmbed(interaction.user, starter);

                await interaction.update({
                    embeds: [welcomeEmbed],
                    components: []
                });
                return;
            }

            // Default: pass to tutorial.js for go_association
            return null; // Let the main handler deal with it
        } catch (error) {
            console.error('Error handling start button:', error);
            throw error;
        }
    }
};
