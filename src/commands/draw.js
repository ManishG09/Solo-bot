/**
 * /draw Command
 * Phase 1: Gacha summoning system
 */

const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require('discord.js');
const User = require('../models/User');
const GachaService = require('../services/gachaService');
const CONSTANTS = require('../utils/constants');
const { getShadowFragmentReward } = require('../services/rewardService');

module.exports = {
    name: 'draw',
    description: 'Summon hunters using Essence Stones',
    slashData: new SlashCommandBuilder()
        .setName('draw')
        .setDescription('Summon hunters using Essence Stones')
        .addStringOption(option =>
            option.setName('type')
                .setDescription('Type of summon')
                .setRequired(false)
                .addChoices(
                    { name: '🎴 Single Pull (100 Essence)', value: 'single' },
                    { name: '🎴 x10 Multi Pull (900 Essence)', value: 'multi' }
                )),

    async execute(ctx) {
        const { input, reply, isInteraction, dbUser } = ctx;

        try {
            if (!dbUser) {
                return reply({
                    content: '❌ You need to register first! Use `/start` to begin.',
                    ephemeral: true
                });
            }

            const pullType = isInteraction ? input.options.getString('type') : null;

            // If no type specified, show gacha menu
            if (!pullType) {
                const menuEmbed = new EmbedBuilder()
                    .setColor('#FFD700')
                    .setTitle('🎴 Hunter Summoning')
                    .setDescription(`**Your Essence Stones:** 💎 ${dbUser.essenceStones || 0}\n**Pity Count:** ${dbUser.pullsSinceSR || 0}/50 (Guaranteed SR at 50)`)
                    .addFields(
                        {
                            name: '📊 Current Rates',
                            value: `⭐⭐⭐⭐⭐ SSR: **2%**\n⭐⭐⭐⭐ Epic: **13%**\n⭐⭐⭐ Rare: **35%**\n⭐⭐ Common: **50%**`,
                            inline: true
                        },
                        {
                            name: '💎 Costs',
                            value: `Single Pull: **100** Essence\nx10 Multi: **900** Essence`,
                            inline: true
                        }
                    )
                    .setFooter({ text: 'Soft pity starts at 60 pulls. Hard pity at 90.' });

                const buttons = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('gacha_single')
                            .setLabel('🎴 Single Pull (100)')
                            .setStyle(ButtonStyle.Primary)
                            .setDisabled((dbUser.essenceStones || 0) < CONSTANTS.GACHA.SINGLE_PULL_COST),
                        new ButtonBuilder()
                            .setCustomId('gacha_multi')
                            .setLabel('🎴 x10 Multi (900)')
                            .setStyle(ButtonStyle.Success)
                            .setDisabled((dbUser.essenceStones || 0) < CONSTANTS.GACHA.MULTI_PULL_COST)
                    );

                return reply({ embeds: [menuEmbed], components: [buttons] });
            }

            // Process pull
            await this.processPull(input, dbUser, pullType, reply);

        } catch (error) {
            console.error('[Draw] Error:', error);
            return reply({
                content: '❌ An error occurred during summoning.',
                ephemeral: true
            });
        }
    },

    async processPull(interaction, dbUser, pullType, reply) {
        // Check if can afford
        const affordCheck = GachaService.canAffordPull(dbUser, pullType);
        if (!affordCheck.canAfford) {
            const replyFn = reply || interaction.reply.bind(interaction);
            return replyFn({
                content: `❌ You need **${affordCheck.cost} Essence Stones** for this pull. You have **${dbUser.essenceStones || 0}**.`,
                ephemeral: true
            });
        }

        // Deduct cost
        GachaService.deductPullCost(dbUser, pullType);

        // Perform pull(s)
        let results;
        if (pullType === 'multi') {
            results = await GachaService.multiPull(dbUser);
        } else {
            results = [await GachaService.singlePull(dbUser)];
        }

        const fragmentReward = getShadowFragmentReward(pullType);
        dbUser.shadowFragments = (dbUser.shadowFragments || 0) + fragmentReward;

        // Save user
        await dbUser.save();

        // Create result embed
        const resultEmbed = this.createResultEmbed(results, dbUser, pullType, fragmentReward);

        if (reply) {
            return reply({ embeds: [resultEmbed], components: [] });
        } else if (interaction.replied || interaction.deferred) {
            await interaction.editReply({ embeds: [resultEmbed], components: [] });
        } else {
            await interaction.reply({ embeds: [resultEmbed] });
        }
    },

    createResultEmbed(results, dbUser, pullType, fragmentReward = 0) {
        // Find best pull for color
        const rarityOrder = ['SSR', 'Epic', 'Rare', 'Common'];
        const bestResult = results.reduce((best, curr) => {
            return rarityOrder.indexOf(curr.rarity) < rarityOrder.indexOf(best.rarity) ? curr : best;
        });

        const embed = new EmbedBuilder()
            .setColor(GachaService.getRarityColor(bestResult.rarity))
            .setTitle(pullType === 'multi' ? '🎴 x10 Multi Summon Results!' : '🎴 Summon Result!')
            .setFooter({ text: `Essence Stones: ${dbUser.essenceStones} | Pity: ${dbUser.pullsSinceSR || 0}/50` });

        // Group results by rarity
        const grouped = {
            SSR: [],
            Epic: [],
            Rare: [],
            Common: []
        };

        results.forEach(r => {
            grouped[r.rarity].push(r);
        });

        // Build description
        let description = '';

        for (const rarity of rarityOrder) {
            if (grouped[rarity].length > 0) {
                const emoji = rarity === 'SSR' ? '🌟' : rarity === 'Epic' ? '💜' : rarity === 'Rare' ? '💙' : '⚪';
                description += `\n**${emoji} ${rarity}**\n`;

                grouped[rarity].forEach(r => {
                    const stars = GachaService.getStarsDisplay(r.stars);
                    const status = r.isNew ? '**NEW!**' : `x${r.duplicateCount} (Use /ascend)`;
                    description += `${r.hunter.emoji || '👤'} ${r.hunter.name} ${stars} - ${status}\n`;
                });
            }
        }

        // Highlight SSR pulls
        const ssrCount = grouped.SSR.length;
        if (ssrCount > 0) {
            embed.setAuthor({ name: `🎉 ${ssrCount > 1 ? `${ssrCount}x SSR PULL!` : 'SSR PULL!'}` });
        }

        if (fragmentReward > 0) {
            description += `\n**Shadow Fragments:** +${fragmentReward} (Total: ${dbUser.shadowFragments || 0})\n`;
        }

        embed.setDescription(description || 'No results to display.');

        return embed;
    },

    // Button handler for gacha buttons
    async handleButton(interaction, customId, dbUser) {
        if (customId === 'gacha_single') {
            await this.processPull(interaction, dbUser, 'single');
            return true;
        }
        if (customId === 'gacha_multi') {
            await this.processPull(interaction, dbUser, 'multi');
            return true;
        }
        return false;
    }
};
