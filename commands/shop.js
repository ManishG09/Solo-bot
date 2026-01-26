const { checkRegistration } = require('../utils/validators');

module.exports = {
    name: 'shop',
    description: 'View available hunter packs and items',
    async execute(ctx) {
        if (!await checkRegistration(ctx)) return;

        // TODO: Implement shop logic
        return ctx.reply({ content: '🏪 Shop logic coming soon!', ephemeral: true });
    }
};
