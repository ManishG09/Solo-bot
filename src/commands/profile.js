const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require('discord.js');
const SystemUI = require('../services/systemUI');
const User = require('../models/User');
const { updateStamina, getRequiredXP } = require('../services/userService');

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
                try {
                    const fetchedUser = input.client.users.cache.get(targetId);
                    if (fetchedUser) targetDiscordUser = fetchedUser;
                } catch (e) { }
            }
        }

        try {
            const dbUser = await User.findOne({ userId: targetId });

            if (!dbUser) {
                const errorMsg = targetId === userId
                    ? 'Use `/start` to awaken your abilities.'
                    : 'Target user has not awakened yet.';
                return reply({ embeds: [SystemUI.createSystemEmbed('⚠️ Error', errorMsg, 'WARNING_RED')], ephemeral: true });
            }

            // Update Stamina and detect regeneration
            const staminaData = updateStamina(dbUser);
            await dbUser.save();

            // 1. Calculate Player Power (CP)
            const totalStats = (dbUser.stats.strength || 10) +
                (dbUser.stats.vitality || 10) +
                (dbUser.stats.agility || 10) +
                (dbUser.stats.intelligence || 10) +
                (dbUser.stats.perception || 10);

            const playerCP = (totalStats * 10) + (dbUser.level * 100);

            // 2. Calculate Active Hunter Stats (Base vs Total)
            const statCalculator = require('../utils/statCalculator');
            const activeHunter = dbUser.hunters.find(h => h.instanceId === dbUser.activeHunterId) || dbUser.hunters[0];

            let hunterStats = null;
            if (activeHunter) {
                const base = statCalculator.calculateCombatStats(activeHunter, {
                    rarity: activeHunter.rarity,
                    ascension: activeHunter.ascension || 0,
                    entityType: 'HUNTER',
                    playerStats: null, // No resonance
                    applyInternalScale: false
                });

                const total = statCalculator.calculateCombatStats(activeHunter, {
                    rarity: activeHunter.rarity,
                    ascension: activeHunter.ascension || 0,
                    entityType: 'HUNTER',
                    playerStats: dbUser.stats, // Include resonance
                    applyInternalScale: false
                });

                hunterStats = { base, total };
            }

            const xpNeeded = getRequiredXP(dbUser.level);
            const profileEmbed = SystemUI.createStatusEmbed(dbUser, activeHunter, targetDiscordUser, staminaData, xpNeeded, hunterStats, playerCP);

            const components = [];
            if (targetId === userId && (dbUser.attributePoints || 0) > 0) {
                components.push(new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setCustomId('distribute_ap')
                        .setLabel('✨ Distribute AP')
                        .setStyle(ButtonStyle.Success)
                ));
            }

            const response = await reply({ embeds: [profileEmbed], components });

            if (components.length > 0) {
                const collector = response.createMessageComponentCollector({
                    filter: i => i.user.id === userId,
                    time: 60000
                });

                collector.on('collect', async i => {
                    if (i.customId === 'distribute_ap' || i.customId.startsWith('add_')) {
                        // Rank-based stat ceilings
                        const rankCaps = { 'E': 125, 'D': 250, 'C': 500, 'B': 1000, 'A': 2000, 'S': 5000 };
                        const currentRank = dbUser.associationRank || 'E';
                        const ceiling = rankCaps[currentRank] || 125;

                        if (i.customId.startsWith('add_')) {
                            // Total attributes sum for ceiling check
                            const currentTotal = (dbUser.stats.strength || 10) +
                                (dbUser.stats.vitality || 10) +
                                (dbUser.stats.agility || 10) +
                                (dbUser.stats.intelligence || 10) +
                                (dbUser.stats.perception || 10);

                            if (currentTotal >= ceiling) {
                                return await i.reply({
                                    embeds: [SystemUI.createSystemEmbed(
                                        '🛡️ Stat Ceiling Reached',
                                        `As an **${currentRank}-Rank** Hunter, you cannot exceed **${ceiling}** total attribute points.\n\n` +
                                        `Use \`/rankup\` to increase your potential!`,
                                        'WARNING_RED'
                                    )],
                                    ephemeral: true
                                });
                            }

                            const attrMap = { 'add_str': 'strength', 'add_vit': 'vitality', 'add_agi': 'agility', 'add_int': 'intelligence', 'add_per': 'perception' };
                            const attrKey = attrMap[i.customId];

                            if (dbUser.attributePoints > 0) {
                                dbUser.attributePoints -= 1;
                                dbUser.stats[attrKey] = (dbUser.stats[attrKey] || 0) + 1;
                                await dbUser.save();
                            }
                        }

                        // RECALCULATE for updated display
                        const updatedTotal = (dbUser.stats.strength || 10) +
                            (dbUser.stats.vitality || 10) +
                            (dbUser.stats.agility || 10) +
                            (dbUser.stats.intelligence || 10) +
                            (dbUser.stats.perception || 10);

                        const updatedCP = (updatedTotal * 10) + (dbUser.level * 100);

                        let updatedHunterStats = null;
                        if (activeHunter) {
                            const base = statCalculator.calculateCombatStats(activeHunter, {
                                rarity: activeHunter.rarity,
                                ascension: activeHunter.ascension || 0,
                                entityType: 'HUNTER',
                                playerStats: null,
                                applyInternalScale: false
                            });
                            const total = statCalculator.calculateCombatStats(activeHunter, {
                                rarity: activeHunter.rarity,
                                ascension: activeHunter.ascension || 0,
                                entityType: 'HUNTER',
                                playerStats: dbUser.stats,
                                applyInternalScale: false
                            });
                            updatedHunterStats = { base, total };
                        }

                        if (dbUser.attributePoints <= 0) {
                            const updatedProfile = SystemUI.createStatusEmbed(dbUser, activeHunter, targetDiscordUser, staminaData, xpNeeded, updatedHunterStats, updatedCP);
                            return await i.update({ embeds: [updatedProfile], components: [] });
                        }

                        const distEmbed = SystemUI.createSystemEmbed(
                            '✨ Attribute Distribution',
                            `Select an attribute to increase. You have **${dbUser.attributePoints}** AP.\n\n` +
                            `Current Total: **${updatedTotal} / ${ceiling}** (Rank Cap)\n\n` +
                            `💪 **Strength**: Attack Power\n` +
                            `🛡️ **Vitality**: Health & Defense\n` +
                            `💨 **AGI**: Speed & Attack\n` +
                            `🧠 **INT**: Mana & Scaling\n` +
                            `👁️ **PER**: Crit & Detection`,
                            'SYSTEM_BLUE'
                        );

                        const distRow = new ActionRowBuilder().addComponents(
                            new ButtonBuilder().setCustomId('add_str').setLabel('STR').setStyle(ButtonStyle.Primary),
                            new ButtonBuilder().setCustomId('add_vit').setLabel('VIT').setStyle(ButtonStyle.Primary),
                            new ButtonBuilder().setCustomId('add_agi').setLabel('AGI').setStyle(ButtonStyle.Primary),
                            new ButtonBuilder().setCustomId('add_int').setLabel('INT').setStyle(ButtonStyle.Primary),
                            new ButtonBuilder().setCustomId('add_per').setLabel('PER').setStyle(ButtonStyle.Primary)
                        );

                        await i.update({ embeds: [distEmbed], components: [distRow] });
                    }
                });
            }

        } catch (error) {
            console.error('Error in /profile command:', error);
            await reply({
                embeds: [SystemUI.createSystemEmbed('🚫 System Error', 'Could not retrieve status.', 'WARNING_RED')],
                ephemeral: true
            });
        }
    }
};
