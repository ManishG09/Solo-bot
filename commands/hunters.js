const { SlashCommandBuilder } = require('discord.js');
const { createHuntersListEmbed } = require('../utils/embedBuilder');

module.exports = {
    name: 'hunters',
    description: 'View all your owned hunters',
    slashData: new SlashCommandBuilder()
        .setName('hunters')
        .setDescription('View all your owned hunters')
        .addIntegerOption(option =>
            option.setName('page')
                .setDescription('Page number')
                .setRequired(false)),

    async execute(ctx) {
        const { dbUser, isInteraction, input, args, reply } = ctx;

        let page = 0;
        if (isInteraction) {
            page = Math.max(0, (input.options.getInteger('page') || 1) - 1);
        } else if (args[0]) {
            page = Math.max(0, parseInt(args[0]) - 1);
        }

        const embed = createHuntersListEmbed(dbUser, page);
        await reply({ embeds: [embed] });
    }
};
