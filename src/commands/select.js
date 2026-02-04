/**
 * /select Command
 * Select a hunter leader by their inventory ID
 */

const { SlashCommandBuilder } = require('discord.js');
const SystemUI = require('../services/systemUI');

module.exports = {
    name: 'select',
    description: 'Select a hunter as your team leader',
    slashData: new SlashCommandBuilder()
        .setName('select')
        .setDescription('Select a hunter as your team leader')
        .addIntegerOption(opt =>
            opt.setName('id')
                .setDescription('The ID of the hunter from /inv')
                .setRequired(true)),

    async execute(ctx) {
        const { input, reply, dbUser, isInteraction, args } = ctx;

        try {
            let index;
            if (isInteraction) {
                index = input.options.getInteger('id');
            } else {
                index = parseInt(args[0]);
            }

            if (!index || isNaN(index)) {
                return reply({
                    content: '❌ Please provide a valid hunter ID from your `/inv`. (Usage: `/select 1`)',
                    ephemeral: true
                });
            }

            const numericIndex = index - 1; // 1-based to 0-based

            // Get hunters sorted by the same logic as /inv
            const rarityOrder = { SSR: 0, Epic: 1, Rare: 2, Common: 3 };
            const sortedHunters = [...dbUser.hunters].sort((a, b) => {
                const rA = rarityOrder[a.rarity] !== undefined ? rarityOrder[a.rarity] : 4;
                const rB = rarityOrder[b.rarity] !== undefined ? rarityOrder[b.rarity] : 4;
                if (rA !== rB) return rA - rB;
                const nameCompare = a.name.localeCompare(b.name);
                if (nameCompare !== 0) return nameCompare;
                return (a.instanceId || 0) - (b.instanceId || 0); // Tie-breaker for duplicates
            });

            if (numericIndex < 0 || numericIndex >= sortedHunters.length) {
                return reply({
                    content: `❌ Invalid ID! Please use a number between 1 and ${sortedHunters.length} from your \`/inv\`.`,
                    ephemeral: true
                });
            }

            const selectedHunter = sortedHunters[numericIndex];

            // Update active hunter
            dbUser.activeHunterId = selectedHunter.instanceId;
            await dbUser.save();

            const typeEmoji = { Fire: '🔥', Water: '💧', Nature: '🌿', Dark: '🌑', Light: '✨', Wind: '💨' }[selectedHunter.type] || '';
            const evoText = selectedHunter.ascension > 0 ? ` [Evo ${selectedHunter.ascension}]` : '';

            const embed = SystemUI.createSystemEmbed(
                '👑 NEW LEADER SELECTED',
                `**${selectedHunter.name}**${evoText} ${typeEmoji} is now leading your team!\n\n` +
                `This hunter will be used in \`/hunt\` and \`/gate\` missions.`,
                'SUCCESS_GREEN'
            );

            return reply({ embeds: [embed] });

        } catch (error) {
            console.error('[Select] Error:', error);
            return reply({
                content: '❌ An error occurred during leader selection.',
                ephemeral: true
            });
        }
    }
};
