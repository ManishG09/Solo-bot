const { SlashCommandBuilder } = require('discord.js');
const SystemUI = require('../services/systemUI');
const { rollHunterForPack, formatHunterInstance } = require('../services/rewardService');
const { canAddHunter } = require('../services/userService');
const CONSTANTS = require('../utils/constants');

module.exports = {
    name: 'shop',
    description: 'View available hunter packs and items',
    slashData: new SlashCommandBuilder()
        .setName('shop')
        .setDescription('View available hunter packs and items')
        .addSubcommand(subcommand =>
            subcommand
                .setName('list')
                .setDescription('List available packs'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('buy')
                .setDescription('Purchase a hunter pack')
                .addStringOption(option =>
                    option.setName('pack')
                        .setDescription('The pack to buy')
                        .setRequired(true)
                        .addChoices(
                            { name: `Basic (${CONSTANTS.PACK_COSTS.BASIC}g)`, value: 'basic' },
                            { name: `Premium (${CONSTANTS.PACK_COSTS.PREMIUM}g)`, value: 'premium' }
                        ))),

    async execute(ctx) {
        const { reply } = ctx;

        // Shop temporarily disabled while being redesigned
        const embed = SystemUI.createSystemEmbed(
            '🏪 Shop Under Renovation',
            `${SystemUI.createHeader('Coming Soon')}

The Hunter Association is upgrading its facilities.

**New Features Coming:**
🧪 **Consumables** - Potions, Keys, Tokens
👻 **Shadow Enhancement** - Upgrade your shadows
🎁 **Daily Deals** - Special rotating offers

Check back soon, Hunter!`,
            'SYSTEM_BLUE'
        );

        return reply({ embeds: [embed] });
    }
};
