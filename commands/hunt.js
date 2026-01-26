const { isUserRegistered } = require('../utils/validators');

module.exports = {
    name: 'hunt',
    description: 'Start a hunt against a random monster',
    async execute(interaction) {
        const registered = await isUserRegistered(interaction.user.id);
        if (!registered) {
            return interaction.reply({
                content: '❌ You must use `/start` to begin your journey before you can hunt!',
                ephemeral: true
            });
        }
        // TODO: Implement full hunt logic (pre-battle, battle, rewards)
        return interaction.reply({ content: '🏹 Hunt logic coming soon! You are registered.', ephemeral: true });
    }
};
