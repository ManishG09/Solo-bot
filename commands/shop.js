const { SlashCommandBuilder } = require('discord.js');
const { createShopEmbed, createPackOpeningEmbed, createErrorEmbed } = require('../utils/embedBuilder');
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
        const { userId, dbUser, isInteraction, input, args, reply } = ctx;

        // Determine if it's a "buy" action
        let action = 'list';
        let packType = null;

        if (isInteraction) {
            action = input.options.getSubcommand();
            if (action === 'buy') {
                packType = input.options.getString('pack');
            }
        } else {
            if (args[0] === 'buy') {
                action = 'buy';
                packType = args[1]?.toLowerCase();
            }
        }

        if (action === 'buy') {
            if (!packType || !['basic', 'premium'].includes(packType)) {
                return reply({ embeds: [createErrorEmbed('Please specify a valid pack: `basic` or `premium`.')], ephemeral: true });
            }

            // Check collection limit
            if (!canAddHunter(dbUser)) {
                return reply({
                    embeds: [createErrorEmbed(`🚫 Hunter collection full! You can only have **${CONSTANTS.COLLECTION.MAX_HUNTERS}** hunters. Consider releasing some hunters first.`)],
                    ephemeral: true
                });
            }

            const cost = packType === 'basic' ? CONSTANTS.PACK_COSTS.BASIC : CONSTANTS.PACK_COSTS.PREMIUM;

            if (dbUser.gold < cost) {
                return reply({
                    embeds: [createErrorEmbed(`Insufficient gold! You need 💰 **${cost}** but only have 💰 **${dbUser.gold}**.`)],
                    ephemeral: true
                });
            }

            try {
                const hunterTemplate = await rollHunterForPack(packType);
                const hunterInstance = formatHunterInstance(hunterTemplate);

                dbUser.gold -= cost;
                dbUser.hunters.push(hunterInstance);
                await dbUser.save();

                const openingEmbed = createPackOpeningEmbed(hunterInstance);
                return reply({ embeds: [openingEmbed] });
            } catch (error) {
                console.error('Error in shop buy:', error);
                return reply({ embeds: [createErrorEmbed('An error occurred during purchase.')], ephemeral: true });
            }
        }

        // Default: List shop menu
        const shopEmbed = createShopEmbed(dbUser);
        return reply({ embeds: [shopEmbed] });
    }
};
