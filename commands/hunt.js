module.exports = {
    name: 'hunt',
    description: 'Start a hunt against a random monster',
    async execute(ctx) {
        // TODO: Implement full hunt logic
        return ctx.reply({ content: '🏹 Hunt logic coming soon! You are registered.', ephemeral: true });
    }
};
