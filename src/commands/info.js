const { SlashCommandBuilder } = require('discord.js');
const hunter = require('./hunter');

module.exports = {
    name: 'info',
    description: 'Quickly view hunter stats and equipment',
    slashData: new SlashCommandBuilder()
        .setName('info')
        .setDescription('Quickly view hunter stats and equipment')
        .addIntegerOption(opt => opt.setName('id').setDescription('Hunter instance ID').setRequired(false)),

    async execute(ctx) {
        // Alias to /hunter view
        ctx.input.options.getSubcommand = () => 'view';
        return hunter.execute(ctx);
    }
};
