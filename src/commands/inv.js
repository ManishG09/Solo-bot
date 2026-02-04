/**
 * /inv Command
 * View all hunters in your inventory listed individually for selection
 */

const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const SystemUI = require('../services/systemUI');

const HUNTERS_PER_PAGE = 10;

// Rarity badge display
const RARITY_BADGE = {
    SSR: '`SSR`',
    Epic: '`SR`',
    Rare: '`R`',
    Common: '`C`'
};

module.exports = {
    name: 'inv',
    description: 'View your hunter inventory and equipment',
    slashData: new SlashCommandBuilder()
        .setName('inv')
        .setDescription('View your hunter inventory and equipment')
        .addStringOption(option =>
            option.setName('view')
                .setDescription('What to view')
                .addChoices(
                    { name: 'Hunters', value: 'hunters' },
                    { name: 'Equipment', value: 'equipment' }
                )),

    async execute(ctx) {
        const { reply, dbUser, userId, input } = ctx;

        const view = input.options?.getString('view') || 'hunters';

        try {
            // Equipment View
            if (view === 'equipment') {
                const items = dbUser.inventory || [];

                if (items.length === 0) {
                    return reply({
                        embeds: [SystemUI.createSystemEmbed(
                            '🎒 Equipment Inventory',
                            'Your equipment inventory is empty!\n\nDefeat monsters and bosses to get gear drops!',
                            'SYSTEM_BLUE'
                        )],
                        ephemeral: true
                    });
                }

                // Sort by rarity
                const rarityOrder = { SSR: 0, SR: 1, Rare: 2, Common: 3 };
                const sortedItems = [...items].sort((a, b) => {
                    const rA = rarityOrder[a.rarity] !== undefined ? rarityOrder[a.rarity] : 4;
                    const rB = rarityOrder[b.rarity] !== undefined ? rarityOrder[b.rarity] : 4;
                    return rA - rB;
                });

                const embed = new EmbedBuilder()
                    .setColor('#FFD700')
                    .setTitle('🎒 Equipment Inventory')
                    .setDescription(
                        `**Total Items:** ${sortedItems.length}\n\n` +
                        sortedItems.map((item, i) => {
                            const equippedTag = item.isEquipped ? ' ✅ **(Equipped)**' : '';
                            const statsText = Object.entries(item.stats)
                                .filter(([_, value]) => value > 0)
                                .map(([stat, value]) => `+${value} ${stat.substring(0, 3).toUpperCase()}`)
                                .join(' ');

                            return `**${i + 1}.** [\`${item.rarity}\`] **${item.name}** (${item.type})${equippedTag}\n` +
                                `   ${statsText}\n` +
                                `   ID: \`${item.itemId}\``;
                        }).join('\n\n')
                    )
                    .setFooter({ text: 'Use /equip to manage your equipment' });

                return reply({ embeds: [embed] });
            }

            // Hunter View (default)
            const hunters = dbUser.hunters || [];

            if (hunters.length === 0) {
                return reply({
                    embeds: [SystemUI.createSystemEmbed(
                        '📦 Hunter Inventory',
                        'Your inventory is empty!\n\nUse `/draw` to summon hunters!',
                        'SYSTEM_BLUE'
                    )],
                    ephemeral: true
                });
            }

            // Sort hunters by level (descending), then rarity (SSR first), then name
            const rarityOrder = { SSR: 0, Epic: 1, Rare: 2, Common: 3 };
            const sortedHunters = [...hunters].sort((a, b) => {
                // 1. Level (Highest first)
                if ((b.level || 1) !== (a.level || 1)) return (b.level || 1) - (a.level || 1);

                // 2. Rarity (SSR first)
                const rA = rarityOrder[a.rarity] !== undefined ? rarityOrder[a.rarity] : 4;
                const rB = rarityOrder[b.rarity] !== undefined ? rarityOrder[b.rarity] : 4;
                if (rA !== rB) return rA - rB;

                // 3. Name
                const nameCompare = a.name.localeCompare(b.name);
                if (nameCompare !== 0) return nameCompare;

                return (a.instanceId || 0) - (b.instanceId || 0); // Tie-breaker for duplicates
            });

            // Pagination
            const totalPages = Math.ceil(sortedHunters.length / HUNTERS_PER_PAGE);
            let currentPage = 0;

            const createEmbed = (page) => {
                const start = page * HUNTERS_PER_PAGE;
                const end = start + HUNTERS_PER_PAGE;
                const pageHunters = sortedHunters.slice(start, end);

                const embed = new EmbedBuilder()
                    .setColor('#9D00FF')
                    .setTitle('📦 Hunter Inventory')
                    .setDescription(
                        `**Total:** ${sortedHunters.length} hunters\n` +
                        `Use \`/select <ID>\` to pick a team leader.\n\n` +
                        pageHunters.map((h, i) => {
                            const globalIndex = start + i + 1;
                            const typeEmoji = { Fire: '🔥', Water: '💧', Nature: '🌿', Dark: '🌑', Light: '✨', Wind: '💨' }[h.type] || '';
                            const evoText = h.ascension > 0 ? `[Evo ${h.ascension}]` : '';
                            const leaderTag = h.instanceId === dbUser.activeHunterId ? ' 👑 **(Leader)**' : '';
                            const badge = RARITY_BADGE[h.rarity] || '`?`';
                            const instanceText = `(ID: ${h.instanceId})`;

                            return `**#${globalIndex}** | ${badge} **${h.name}** ${evoText} ${typeEmoji}${leaderTag}\n` +
                                `   Lvl ${h.level || 1} | ${instanceText}`;
                        }).join('\n\n')
                    )
                    .setFooter({ text: `Page ${page + 1}/${totalPages} • Lists all individual copies` });

                return embed;
            };

            const createButtons = (page) => {
                return new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setCustomId('inv_prev')
                        .setLabel('◀ Prev')
                        .setStyle(ButtonStyle.Secondary)
                        .setDisabled(page === 0),
                    new ButtonBuilder()
                        .setCustomId('inv_next')
                        .setLabel('Next ▶')
                        .setStyle(ButtonStyle.Secondary)
                        .setDisabled(page >= totalPages - 1)
                );
            };

            const response = await reply({
                embeds: [createEmbed(currentPage)],
                components: totalPages > 1 ? [createButtons(currentPage)] : []
            });

            if (totalPages > 1) {
                const collector = response.createMessageComponentCollector({
                    filter: i => i.user.id === userId,
                    time: 60000
                });

                collector.on('collect', async i => {
                    if (i.customId === 'inv_prev') {
                        currentPage = Math.max(0, currentPage - 1);
                    } else if (i.customId === 'inv_next') {
                        currentPage = Math.min(totalPages - 1, currentPage + 1);
                    }

                    await i.update({
                        embeds: [createEmbed(currentPage)],
                        components: [createButtons(currentPage)]
                    });
                });

                collector.on('end', async () => {
                    try {
                        await response.edit({ components: [] });
                    } catch (e) { }
                });
            }

        } catch (error) {
            console.error('[Inv] Error:', error);
            return reply({
                content: '❌ An error occurred while fetching inventory.',
                ephemeral: true
            });
        }
    }
};
