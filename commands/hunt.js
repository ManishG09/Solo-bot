const { checkRegistration } = require('../utils/validators');

module.exports = {
    name: 'hunt',
    description: 'Start a hunt against a random monster',
    async execute(ctx) {
        if (!await checkRegistration(ctx)) return;

        // TODO: Implement full hunt logic
        return ctx.reply({ content: '🏹 Hunt logic coming soon! You are registered.', ephemeral: true });
    }
};
