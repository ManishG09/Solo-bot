const { isUserRegistered } = require('../utils/validators');

module.exports = {
    name: 'profile',
    async execute(ctx) {
        const { userId, reply } = ctx;
        const registered = await isUserRegistered(userId);
        if (!registered) {
            return reply({ content: '❌ You must use `/start` to begin your journey before you can view your profile!', ephemeral: true });
        }
        // TODO: Implement profile logic
    }
};
