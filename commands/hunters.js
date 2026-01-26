const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } = require('discord.js');
const { createErrorEmbed } = require('../utils/embedBuilder');

module.exports = {
    name: 'hunters',
    description: 'View your hunter collection',
    slashData: new SlashCommandBuilder()
        .setName('hunters')
        .setDescription('View your hunter collection')
        .addStringOption(option =>
            option.setName('sort')
                .setDescription('Sort hunters by')
                .setRequired(false)
                .addChoices(
                    { name: 'Level (Highest First)', value: 'level' },
                    { name: 'Rarity (Epic First)', value: 'rarity' },
                    { name: 'Recently Acquired', value: 'recent' },
                    { name: 'Type', value: 'type' }
                )),

    async execute(ctx) {
        const { userId, dbUser, isInteraction, input, args, reply } = ctx;

        if (!dbUser.hunters || dbUser.hunters.length === 0) {
            return reply({
                embeds: [createErrorEmbed('You don\'t have any hunters yet! Use `/start` to begin.')],
                ephemeral: true
            });
        }

        let sortBy = 'level'; // default
        if (isInteraction) {
            sortBy = input.options.getString('sort') || 'level';
        } else if (args.length > 0) {
            sortBy = args[0].toLowerCase();
        }

        // Sort hunters
        let sortedHunters = [...dbUser.hunters];
        switch (sortBy) {
            case 'rarity':
                const rarityOrder = { 'Epic': 3, 'Rare': 2, 'Common': 1 };
                sortedHunters.sort((a, b) => (rarityOrder[b.rarity] || 0) - (rarityOrder[a.rarity] || 0));
                break;
            case 'recent':
                sortedHunters.sort((a, b) => new Date(b.acquiredAt) - new Date(a.acquiredAt));
                break;
            case 'type':
                sortedHunters.sort((a, b) => a.type.localeCompare(b.type));
                break;
            case 'level':
            default:
                sortedHunters.sort((a, b) => b.level - a.level || b.xp - a.xp);
                break;
        }

        const huntersPerPage = 5;
        const totalPages = Math.ceil(sortedHunters.length / huntersPerPage);
        let currentPage = 0;

        const generateEmbed = (page) => {
            const start = page * huntersPerPage;
            const end = start + huntersPerPage;
            const pageHunters = sortedHunters.slice(start, end);

            const embed = new EmbedBuilder()
                .setTitle(`🎒 ${dbUser.username}'s Hunter Collection`)
                .setDescription(`Showing ${start + 1}-${Math.min(end, sortedHunters.length)} of ${sortedHunters.length} hunters\nSorted by: **${sortBy}**`)
                .setColor('#3498db')
                .setFooter({ text: `Page ${page + 1}/${totalPages} • Use /switch [id] to change active hunter` });

            pageHunters.forEach(hunter => {
                const isActive = hunter.hunterId === dbUser.activeHunterId;
                const activeIndicator = isActive ? '✅ **[ACTIVE]**' : '';

                const rarityEmoji = {
                    'Common': '⚪',
                    'Rare': '🔵',
                    'Epic': '🟣'
                }[hunter.rarity] || '⚪';

                const typeEmoji = {
                    'Fire': '🔥',
                    'Water': '💧',
                    'Nature': '🌿',
                    'Light': '✨',
                    'Dark': '🌑'
                }[hunter.type] || '';

                const stats = `HP: ${hunter.maxHp} | ATK: ${hunter.attack} | DEF: ${hunter.defense} | SPD: ${hunter.speed} | SP: ${hunter.specialPower}`;
                const battleStats = `Battles: ${hunter.totalHunts || 0} | W: ${hunter.wins || 0} | L: ${hunter.losses || 0}`;

                let cooldownInfo = '';
                if (hunter.cooldownUntil && hunter.cooldownUntil > new Date()) {
                    const remainingMs = hunter.cooldownUntil - new Date();
                    const remainingMins = Math.ceil(remainingMs / 60000);
                    cooldownInfo = `\n⏳ Cooldown: ${remainingMins}m remaining`;
                }

                embed.addFields({
                    name: `${rarityEmoji} ${hunter.emoji || '👤'} ${hunter.name} ${typeEmoji} - Lvl ${hunter.level} ${activeIndicator}`,
                    value: `ID: \`${hunter.hunterId}\` | XP: ${hunter.xp}/${hunter.level * 100}\n${stats}\n${battleStats}${cooldownInfo}`,
                    inline: false
                });
            });

            return embed;
        };

        const generateButtons = (page) => {
            return new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('first')
                    .setLabel('⏮️ First')
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(page === 0),
                new ButtonBuilder()
                    .setCustomId('prev')
                    .setLabel('◀️ Previous')
                    .setStyle(ButtonStyle.Primary)
                    .setDisabled(page === 0),
                new ButtonBuilder()
                    .setCustomId('next')
                    .setLabel('Next ▶️')
                    .setStyle(ButtonStyle.Primary)
                    .setDisabled(page === totalPages - 1),
                new ButtonBuilder()
                    .setCustomId('last')
                    .setLabel('Last ⏭️')
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(page === totalPages - 1)
            );
        };

        const embed = generateEmbed(currentPage);
        const components = totalPages > 1 ? [generateButtons(currentPage)] : [];

        const response = await reply({ embeds: [embed], components });

        if (totalPages > 1) {
            const collector = response.createMessageComponentCollector({
                componentType: ComponentType.Button,
                time: 120000 // 2 minutes
            });

            collector.on('collect', async i => {
                if (i.user.id !== userId) {
                    return i.reply({ content: 'These are not your hunters!', ephemeral: true });
                }

                switch (i.customId) {
                    case 'first':
                        currentPage = 0;
                        break;
                    case 'prev':
                        currentPage = Math.max(0, currentPage - 1);
                        break;
                    case 'next':
                        currentPage = Math.min(totalPages - 1, currentPage + 1);
                        break;
                    case 'last':
                        currentPage = totalPages - 1;
                        break;
                }

                await i.update({
                    embeds: [generateEmbed(currentPage)],
                    components: [generateButtons(currentPage)]
                });
            });

            collector.on('end', () => {
                response.edit({ components: [] }).catch(() => { });
            });
        }
    }
};
