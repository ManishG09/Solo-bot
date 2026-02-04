const fs = require('fs');
const path = require('path');
const { MessageFlags } = require('discord.js');
const { checkRegistration } = require('../utils/validators');
const { handleCommandError } = require('../middlewares/errorHandler');
const { createRateLimiter } = require('../middlewares/rateLimiter');
const logger = require('../utils/logger');

const loadCommands = (client) => {
    const commandsPath = path.join(__dirname, '..', 'commands');
    const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

    const loadedCommands = [];
    for (const file of commandFiles) {
        try {
            const filePath = path.join(commandsPath, file);
            const command = require(filePath);
            if ('name' in command && 'execute' in command) {
                client.commands.set(command.name, command);
                loadedCommands.push(command.name);
            } else {
                logger.warn('Skipped command file %s: Missing name or execute property.', file);
            }
        } catch (error) {
            logger.error('Failed to load command file %s: %s', file, error?.message || error);
        }
    }

    logger.info('Commands loaded [%s]: %s', loadedCommands.length, loadedCommands.join(', '));
    return loadedCommands;
};

const registerHandlers = (client, config) => {
    const prefix = config.prefix;
    const limiter = createRateLimiter({ maxRequests: 8, windowMs: 10000 });

    const handleCommand = async (command, input, args = []) => {
        const isInteraction = input.isChatInputCommand?.() || input.isCommand?.();

        // Defer slash commands ASAP to avoid 3s timeout
        if (isInteraction && !input.deferred && !input.replied) {
            try {
                await input.deferReply({ flags: [] });
            } catch (error) {
                if (error.code !== 10062) logger.warn('[Interaction] Failed to defer: %s', error.message);
                return;
            }
        }

        const ctx = {
            userId: isInteraction ? input.user.id : input.author.id,
            user: isInteraction ? input.user : input.author,
            guildId: input.guildId,
            args: args,
            input: input,
            isInteraction,
            reply: async (payload) => {
                if (isInteraction) {
                    if (payload.ephemeral) {
                        payload.flags = [MessageFlags.Ephemeral];
                        delete payload.ephemeral;
                    }

                    try {
                        if (input.replied || input.deferred) {
                            return await input.followUp(payload);
                        }
                        return await input.reply(payload);
                    } catch (error) {
                        logger.warn('Error in ctx.reply (interaction): %s', error.message);
                        try {
                            if (!input.replied && input.deferred) {
                                return await input.editReply(payload);
                            }
                        } catch (e) {
                            logger.warn('[ctx.reply] Final fallback failed: %s', e.message);
                        }
                    }
                } else {
                    return await input.reply(payload);
                }
            }
        };

        // Rate limit (skip for /start and /help)
        const rateLimited = await limiter.check(ctx, command.name);
        if (rateLimited) return;

        // Registration Gatekeeper (Block all except /start or !start)
        if (command.name !== 'start') {
            const registered = await checkRegistration(ctx);
            if (!registered) return;
        }

        try {
            await command.execute(ctx);
        } catch (error) {
            await handleCommandError(error, ctx, command.name);
        }
    };

    // interactionCreate Listener (Slash Commands + Buttons)
    client.on('interactionCreate', async interaction => {
        // Handle Slash Commands
        if (interaction.isChatInputCommand()) {
            const command = client.commands.get(interaction.commandName);
            if (!command) return;
            await handleCommand(command, interaction);
            return;
        }

        // Handle Button Interactions
        if (interaction.isButton()) {
            const customId = interaction.customId;

            // Tutorial buttons
            if (customId.startsWith('tutorial_')) {
                try {
                    const User = require('../models/User');
                    const dbUser = await User.findOne({ userId: interaction.user.id });

                    if (!dbUser) {
                        await interaction.reply({
                            content: '? You need to use `/start` first!',
                            ephemeral: true
                        });
                        return;
                    }

                    // Check if button is still valid (prevent expired interactions)
                    if (dbUser.tutorialCompleted && !customId.includes('skip')) {
                        await interaction.reply({
                            content: '? You have already completed the tutorial!',
                            ephemeral: true
                        });
                        return;
                    }

                    // Route to appropriate handler
                    const startCommand = client.commands.get('start');
                    const tutorialHandler = require('../commands/tutorial');

                    // First check start.js for early tutorial buttons
                    if (['tutorial_decline', 'tutorial_skip', 'tutorial_skip_confirm'].includes(customId)) {
                        if (startCommand && startCommand.handleButton) {
                            const result = await startCommand.handleButton(interaction, customId, dbUser);
                            if (result !== null) return;
                        }
                    }

                    // Handle do_arise separately (it's a special case)
                    if (customId === 'tutorial_do_arise') {
                        await tutorialHandler.handleDoArise(interaction, dbUser);
                        return;
                    }

                    // Then check tutorial.js for all other buttons
                    if (tutorialHandler && tutorialHandler.handleButton) {
                        await tutorialHandler.handleButton(interaction, customId, dbUser);
                    }

                } catch (error) {
                    logger.error('Button interaction error: %s', error?.message || error);
                    try {
                        if (!interaction.replied && !interaction.deferred) {
                            await interaction.reply({
                                content: '? An error occurred. Please try again.',
                                ephemeral: true
                            });
                        }
                    } catch (e) {
                        logger.warn('[Tutorial Button] Error handling failed: %s', e.message);
                    }
                }
            }

            // Gacha buttons (from /draw)
            if (customId.startsWith('gacha_')) {
                try {
                    const User = require('../models/User');
                    const dbUser = await User.findOne({ userId: interaction.user.id });

                    if (!dbUser) {
                        await interaction.reply({
                            content: '? You need to use `/start` first!',
                            ephemeral: true
                        });
                        return;
                    }

                    const drawCommand = client.commands.get('draw');
                    if (drawCommand && drawCommand.handleButton) {
                        await interaction.deferUpdate();
                        await drawCommand.handleButton(interaction, customId, dbUser);
                    }
                } catch (error) {
                    logger.error('[Gacha] Button error: %s', error?.message || error);
                    try {
                        if (!interaction.replied && !interaction.deferred) {
                            await interaction.reply({
                                content: '? An error occurred during summoning.',
                                ephemeral: true
                            });
                        }
                    } catch (e) { }
                }
            }

            return;
        }
    });

    // messageCreate Listener (Prefix Commands)
    client.on('messageCreate', async message => {
        if (!message.content.startsWith(prefix) || message.author.bot) return;

        const args = message.content.slice(prefix.length).trim().split(/ +/);
        const commandName = args.shift().toLowerCase();

        const command = client.commands.get(commandName);
        if (!command) return;

        await handleCommand(command, message, args);
    });
};

module.exports = {
    loadCommands,
    registerHandlers
};
