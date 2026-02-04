const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require('discord.js');
const mongoose = require('mongoose');
const User = require('../models/User');
const SystemUI = require('../services/systemUI');
const { GACHA } = require('../utils/constants');

const BURN_ELIGIBLE = {
    C: true,
    R: true,
    SR: false,
    SSR: false,
    UR: false,
    MYTHIC: false
};

const BURN_REWARDS = {
    C: 1,
    R: 3,
    SR: 10,
    SSR: 25,
    UR: null,
    MYTHIC: null
};

module.exports = {
    name: 'burn',
    description: 'Dispose of unwanted hunters for Commendation Medals',
    slashData: new SlashCommandBuilder()
        .setName('burn')
        .setDescription('Dispose of unwanted hunters for Commendation Medals')
        .addSubcommand(sub =>
            sub.setName('rarity')
                .setDescription('Burn all hunters of a specific rarity')
                .addStringOption(opt =>
                    opt.setName('rarity')
                        .setDescription('Rarity to burn')
                        .setRequired(true)
                        .addChoices(
                            { name: 'C', value: 'C' },
                            { name: 'R', value: 'R' },
                            { name: 'SR', value: 'SR' },
                            { name: 'SSR', value: 'SSR' }
                        )))
        .addSubcommand(sub =>
            sub.setName('duplicates')
                .setDescription('Burn all duplicate hunters (keeps the strongest instance)')),

    async execute(ctx) {
        const { userId, input, reply, isInteraction, args } = ctx;

        // Handle Subcommand for both Slash and Prefix
        let subcommand = 'duplicates'; // Default behavior
        if (isInteraction) {
            subcommand = input.options.getSubcommand();
        } else if (args.length > 0) {
            if (['rarity', 'c', 'r', 'sr', 'ssr'].includes(args[0].toLowerCase())) {
                subcommand = 'rarity';
            }
        }

        const buildTargets = (dbUser, mode, targetRarityRaw) => {
            let targets = [];
            let reason = '';

            if (mode === 'rarity') {
                const rarityMap = {
                    c: 'C',
                    r: 'R',
                    sr: 'SR',
                    ssr: 'SSR',
                    ur: 'UR',
                    mythic: 'MYTHIC'
                };
                const actualRarity = rarityMap[String(targetRarityRaw || '').toLowerCase()] || 'C';

                targets = dbUser.hunters.filter(h => h.rarity === actualRarity);
                reason = `All **${actualRarity}** hunters`;
            } else if (mode === 'duplicates') {
                const hunterGroups = {};
                dbUser.hunters.forEach(h => {
                    if (!hunterGroups[h.hunterId]) hunterGroups[h.hunterId] = [];
                    hunterGroups[h.hunterId].push(h);
                });

                for (const id in hunterGroups) {
                    const group = hunterGroups[id];
                    if (group.length > 1) {
                        // Sort by quality: Level -> Stars -> Strength
                        group.sort((a, b) => {
                            if (b.level !== a.level) return b.level - a.level;
                            if ((b.stars || 0) !== (a.stars || 0)) return (b.stars || 0) - (a.stars || 0);
                            return (b.str || 0) - (a.str || 0);
                        });
                        // Keep the top one, burn the rest
                        targets.push(...group.slice(1));
                    }
                }
                reason = 'All duplicate hunters (keeping strongest)';
            }

            // Exclude Active Hunter
            targets = targets.filter(h => h.instanceId !== dbUser.activeHunterId);

            return { targets, reason };
        };

        const checkLastCopies = (dbUser, targets) => {
            const byHunterId = {};
            dbUser.hunters.forEach(h => {
                byHunterId[h.hunterId] = (byHunterId[h.hunterId] || 0) + 1;
            });
            return targets.filter(t => (byHunterId[t.hunterId] || 0) <= 1);
        };

        try {
            const dbUser = await User.findOne({ userId });
            if (!dbUser) return reply({ content: 'Use `/start` first.', ephemeral: true });

            // Anti-bot throttle (3s)
            if (dbUser.lastBurnAt && (Date.now() - dbUser.lastBurnAt.getTime()) < 3000) {
                const remainingMs = 3000 - (Date.now() - dbUser.lastBurnAt.getTime());
                const remainingSec = Math.max(0.1, Math.ceil((remainingMs / 1000) * 10) / 10);
                return reply({ content: `Burn command cooldown. Please wait ${remainingSec}s.`, ephemeral: true });
            }

            if (dbUser.isInBattle) {
                return reply({ content: 'Cannot burn hunters during combat.', ephemeral: true });
            }

            const targetRarity = (subcommand === 'rarity')
                ? (isInteraction ? input.options.getString('rarity') : (args[1] || args[0]))
                : null;

            const { targets, reason } = buildTargets(dbUser, subcommand, targetRarity);

            if (targets.length === 0) {
                return reply({ embeds: [SystemUI.createSystemEmbed('System', 'No eligible hunters found to burn.', 'WARNING_RED')], ephemeral: true });
            }

            // Absolute block UR/MYTHIC before any other logic
            const blocked = targets.find(h => ['UR', 'MYTHIC'].includes(h.rarity));
            if (blocked) {
                return reply({ content: 'This hunter cannot be burned.', ephemeral: true });
            }

            // Locked protection
            if (targets.some(h => h.isLocked)) {
                return reply({ content: 'Locked hunters cannot be burned.', ephemeral: true });
            }

            const hasHigh = targets.some(h => ['SR', 'SSR'].includes(h.rarity));

            // Eligibility gate (C/R only by default, SR/SSR allowed only if unlocked)
            const ineligible = targets.find(h => {
                if (['SR', 'SSR'].includes(h.rarity)) {
                    return !dbUser.canBurnHighRarity;
                }
                return !BURN_ELIGIBLE[h.rarity];
            });
            if (ineligible) {
                return reply({ content: 'High-rarity burn not unlocked.', ephemeral: true });
            }

            // Last-copy protection
            const lastCopyTargets = checkLastCopies(dbUser, targets);
            const requiresConfirm = hasHigh || lastCopyTargets.length > 0;

            // Calculate Reward
            let totalMedals = 0;
            const summary = {};

            targets.forEach(h => {
                const r = h.rarity || 'C';
                const reward = BURN_REWARDS[r];
                if (!Number.isInteger(reward) || reward < 0) {
                    throw new Error('Invalid burn reward.');
                }
                totalMedals += reward;
                const key = `[${r}] ${h.name}`;
                summary[key] = (summary[key] || 0) + 1;
            });

            // Enforce non-bypass rule (per-hunter reward must be below cheapest summon cost)
            const cheapestSummon = GACHA?.SINGLE_PULL_COST || 100;
            if (Object.values(BURN_REWARDS).some(v => Number.isInteger(v) && v >= cheapestSummon)) {
                throw new Error('Burn reward exceeds allowed economy bounds.');
            }

            const summaryLines = Object.entries(summary).map(([name, count]) => `- ${name} x${count}`);

            // Preview Embed
            const previewEmbed = new EmbedBuilder()
                .setTitle('BURN INVITATION')
                .setColor('#E67E22')
                .setDescription(
                    `You are about to burn **${targets.length}** hunters:\n` +
                    `Target Selection: ${reason}\n\n` +
                    `Hunters to be deleted:\n${summaryLines.slice(0, 10).join('\n')}${summaryLines.length > 10 ? '\n...and more' : ''}`
                )
                .addFields(
                    { name: 'Total Reward', value: `**${totalMedals}** Commendation Medals`, inline: true },
                    { name: 'Warning', value: 'These hunters will be permanently deleted. This cannot be undone.', inline: false }
                );

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('confirm_burn')
                    .setLabel(`CONFIRM BURN (${targets.length})`)
                    .setStyle(ButtonStyle.Danger),
                new ButtonBuilder()
                    .setCustomId('cancel_burn')
                    .setLabel('CANCEL')
                    .setStyle(ButtonStyle.Secondary)
            );

            const response = await reply({ embeds: [previewEmbed], components: [row] });

            const collector = response.createMessageComponentCollector({
                filter: i => i.user.id === userId,
                time: 30000
            });

            collector.on('collect', async i => {
                await i.deferUpdate();

                if (i.customId === 'cancel_burn') {
                    return await i.editReply({ content: 'Burn sequence aborted.', embeds: [], components: [] });
                }

                if (i.customId === 'confirm_burn' && requiresConfirm) {
                    const confirmEmbed = new EmbedBuilder()
                        .setTitle('FINAL CONFIRMATION REQUIRED')
                        .setColor('#C0392B')
                        .setDescription(
                            `This burn includes **${hasHigh ? 'SR/SSR' : 'last-copy'}** hunters.\n` +
                            `Press FINAL CONFIRM to proceed.`
                        );

                    const confirmRow = new ActionRowBuilder().addComponents(
                        new ButtonBuilder()
                            .setCustomId('confirm_burn_final')
                            .setLabel('FINAL CONFIRM')
                            .setStyle(ButtonStyle.Danger),
                        new ButtonBuilder()
                            .setCustomId('cancel_burn')
                            .setLabel('CANCEL')
                            .setStyle(ButtonStyle.Secondary)
                    );

                    return await i.editReply({ embeds: [confirmEmbed], components: [confirmRow] });
                }

                if (i.customId === 'confirm_burn' || i.customId === 'confirm_burn_final') {
                    const usedFinalConfirm = i.customId === 'confirm_burn_final';
                    const session = await mongoose.startSession();
                    session.startTransaction();

                    try {
                        const freshUser = await User.findOne({ userId }).session(session);
                        if (!freshUser) return;

                        if (freshUser.isInBattle) {
                            throw new Error('Cannot burn hunters during combat.');
                        }

                        const freshSelection = buildTargets(freshUser, subcommand, targetRarity);
                        const freshTargets = freshSelection.targets;

                        if (freshTargets.length === 0) {
                            throw new Error('No eligible hunters found to burn.');
                        }

                        const freshBlocked = freshTargets.find(h => ['UR', 'MYTHIC'].includes(h.rarity));
                        if (freshBlocked) {
                            throw new Error('This hunter cannot be burned.');
                        }

                        if (freshTargets.some(h => h.isLocked)) {
                            throw new Error('Locked hunters cannot be burned.');
                        }

                        const freshHasHigh = freshTargets.some(h => ['SR', 'SSR'].includes(h.rarity));
                        const freshIneligible = freshTargets.find(h => {
                            if (['SR', 'SSR'].includes(h.rarity)) {
                                return !freshUser.canBurnHighRarity;
                            }
                            return !BURN_ELIGIBLE[h.rarity];
                        });
                        if (freshIneligible) {
                            throw new Error('High-rarity burn not unlocked.');
                        }

                        const freshLastCopyTargets = checkLastCopies(freshUser, freshTargets);
                        const freshRequiresConfirm = freshHasHigh || freshLastCopyTargets.length > 0;
                        if (freshRequiresConfirm && !usedFinalConfirm) {
                            throw new Error('Confirmation required to burn SR/SSR or last-copy hunters.');
                        }

                        let freshTotalMedals = 0;
                        freshTargets.forEach(h => {
                            const reward = BURN_REWARDS[h.rarity];
                            if (!Number.isInteger(reward) || reward < 0) {
                                throw new Error('Invalid burn reward.');
                            }
                            freshTotalMedals += reward;
                        });

                        const targetIds = freshTargets.map(t => t.instanceId);
                        const initialCount = freshUser.hunters.length;
                        freshUser.hunters = freshUser.hunters.filter(h => !targetIds.includes(h.instanceId));
                        const removedCount = initialCount - freshUser.hunters.length;

                        if (removedCount !== targetIds.length) {
                            throw new Error('Burn failed due to inventory changes. Please try again.');
                        }

                        freshUser.commendationMedals = (freshUser.commendationMedals || 0) + freshTotalMedals;
                        freshUser.lastBurnAt = new Date();
                        await freshUser.save({ session });

                        await session.commitTransaction();

                        const successEmbed = new EmbedBuilder()
                            .setTitle('BURN COMPLETE')
                            .setColor('#F1C40F')
                            .setDescription(
                                `Hunters burned.\n\n` +
                                `Removed: ${removedCount}\n` +
                                `Gained: ${freshTotalMedals} Commendation Medals\n` +
                                `Total Medals: ${freshUser.commendationMedals}`
                            );

                        await i.editReply({ embeds: [successEmbed], components: [] });
                    } catch (err) {
                        await session.abortTransaction();
                        throw err;
                    } finally {
                        session.endSession();
                    }
                }
            });
        } catch (error) {
            console.error('Burn Command Error:', error);
            reply({ content: 'System Error during burn sequence.', ephemeral: true });
        }
    }
};
