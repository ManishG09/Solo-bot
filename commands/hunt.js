const { isUserRegistered } = require('../utils/validators');

module.exports = {
    name: 'hunt',
    description: 'Start a hunt against a random monster',
    async execute(ctx) {
        const { userId, reply } = ctx;
        const registered = await isUserRegistered(userId);
        if (!registered) {
            return reply({
                content: '❌ You must use `/start` to begin your journey before you can hunt!',
                ephemeral: true
            });
        }
        // TODO: Implement full hunt logic
        return reply({ content: '🏹 Hunt logic coming soon! You are registered.', ephemeral: true });
    }
};
