/**
 * /ascend Command
 * Manually ascend hunters by consuming duplicate copies
 */

const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require('discord.js');
const User = require('../models/User');
const Hunter = require('../models/Hunter');
const SystemUI = require('../services/systemUI');
const CONSTANTS = require('../utils/constants');

module.exports = {
    name: 'ascend',
    description: 'Ascend a hunter using duplicate copies',
    slashData: new SlashCommandBuilder()
        .setName('ascend')
        .setDescription('Ascend a hunter using duplicate copies')
        .addStringOption(opt =>
            opt.setName('hunter')
                .setDescription('Name of the hunter to ascend')
                .setRequired(false)),

    async execute(ctx) {
        const { input, reply, isInteraction, dbUser, args } = ctx;

        try {
            const hunterName = isInteraction ? input.options.getString('hunter') : (args.length > 0 ? args.join(' ') : null);

            // Group hunters by hunterId to find duplicates
            const hunterGroups = {};
            dbUser.hunters.forEach((h, index) => {
                if (!hunterGroups[h.hunterId]) {
                    hunterGroups[h.hunterId] = [];
                }
                hunterGroups[h.hunterId].push({ ...h.toObject ? h.toObject() : h, arrayIndex: index });
            });

            // Filter to only show hunters with duplicates (2+ copies)
            const ascendable = Object.entries(hunterGroups)
                .filter(([_, copies]) => copies.length >= 2)
                .map(([hunterId, copies]) => ({
                    hunterId: parseInt(hunterId),
                    name: copies[0].name,
                    rarity: copies[0].rarity,
                    copies: copies.length,
                    maxAscended: copies.reduce((max, c) => Math.max(max, c.ascension || 0), 0)
                }));

            // If no hunter specified, show list of ascendable hunters
            if (!hunterName) {
                if (ascendable.length === 0) {
                    return reply({
                        embeds: [SystemUI.createSystemEmbed(
                            '⭐ Hunter Ascension',
                            'You need **2+ copies** of the same hunter to ascend.\n\nKeep pulling from `/draw` to get duplicates!',
                            'SYSTEM_BLUE'
                        )],
                        ephemeral: true
                    });
                }

                let description = '**Available for Ascension:**\n\n';
                ascendable.forEach(h => {
                    const currentStars = '⭐'.repeat(h.maxAscended + 1);
                    const canAscendMore = h.maxAscended < CONSTANTS.GACHA.MAX_ASCENSION;
                    description += `${h.rarity === 'SSR' ? '🌟' : h.rarity === 'Epic' ? '💜' : '💙'} **${h.name}** ${currentStars}\n`;
                    description += `   Copies: ${h.copies} | ${canAscendMore ? 'Ready to ascend!' : 'MAX ⭐'}\n\n`;
                });

                description += '\n**Usage:** `/ascend hunter:<name>`';

                return reply({
                    embeds: [new EmbedBuilder()
                        .setColor('#FFD700')
                        .setTitle('⭐ Hunter Ascension')
                        .setDescription(description)
                        .setFooter({ text: 'Each ascension consumes 1 duplicate and gives +5% stats' })]
                });
            }

            // Find the hunter (by ID or Name)
            let targetGroup;
            if (!isNaN(hunterName)) {
                // If it's a number, look for the hunter instance first
                const targetInstance = dbUser.hunters.find(h => h.instanceId === parseInt(hunterName));
                if (targetInstance) {
                    targetGroup = ascendable.find(g => g.hunterId === targetInstance.hunterId);
                }
            }

            if (!targetGroup) {
                targetGroup = ascendable.find(h =>
                    h.name.toLowerCase().includes(hunterName.toLowerCase())
                );
            }

            if (!targetGroup) {
                return reply({
                    content: `❌ Hunter "${hunterName}" not found or doesn't have enough duplicates to ascend.`,
                    ephemeral: true
                });
            }

            // Get all copies of this hunter
            const copies = hunterGroups[targetGroup.hunterId];

            // Find the main (highest ascension) and a fodder copy
            copies.sort((a, b) => (b.ascension || 0) - (a.ascension || 0));
            const mainHunter = copies[0];
            const fodderHunter = copies[copies.length - 1]; // Lowest ascension copy

            if (mainHunter.ascension >= CONSTANTS.GACHA.MAX_ASCENSION) {
                return reply({
                    content: `❌ **${mainHunter.name}** is already at MAX ascension (5⭐)!`,
                    ephemeral: true
                });
            }

            // Perform ascension
            const hunterInArray = dbUser.hunters[mainHunter.arrayIndex];
            hunterInArray.ascension = (hunterInArray.ascension || 0) + 1;

            // Apply stat bonus
            const hunterTemplate = await Hunter.findOne({ hunterId: targetGroup.hunterId });
            if (hunterTemplate) {
                const bonus = 1 + (CONSTANTS.GACHA.ASCENSION_STAT_BONUS * hunterInArray.ascension);
                hunterInArray.maxHp = Math.floor(hunterTemplate.baseHp * bonus);
                hunterInArray.attack = Math.floor(hunterTemplate.baseAtk * bonus);
                hunterInArray.defense = Math.floor(hunterTemplate.baseDef * bonus);
                hunterInArray.speed = Math.floor(hunterTemplate.baseSpeed * bonus);
            }

            // Remove the fodder copy
            dbUser.hunters.splice(fodderHunter.arrayIndex, 1);

            await dbUser.save();

            const newStars = '⭐'.repeat(hunterInArray.ascension + 1);
            const statBonus = hunterInArray.ascension * 5;

            const embed = new EmbedBuilder()
                .setColor('#FFD700')
                .setTitle('⭐ ASCENSION SUCCESSFUL!')
                .setDescription(
                    `**${mainHunter.name}** has been ascended!\n\n` +
                    `**New Rank:** ${newStars}\n` +
                    `**Stat Bonus:** +${statBonus}% to all stats\n\n` +
                    `*1 duplicate was consumed*`
                )
                .setFooter({ text: `Remaining copies: ${copies.length - 1}` });

            return reply({ embeds: [embed] });

        } catch (error) {
            console.error('[Ascend] Error:', error);
            return reply({
                content: '❌ An error occurred during ascension.',
                ephemeral: true
            });
        }
    }
};
