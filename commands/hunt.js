const { isUserRegistered } = require('../utils/validators');

module.exports = {
    name: 'hunt',
    async execute(interaction) {
        const registered = await isUserRegistered(interaction.user.id);
        if (!registered) {
            return interaction.reply({ content: '❌ You must use `/start` to begin your journey before you can hunt!', ephemeral: true });
        }
        // TODO: Implement hunt logic
    }
};

const { isUserRegistered } = require('../utils/validators');

module.exports = {
    name: 'profile',
    async execute(interaction) {
        const registered = await isUserRegistered(interaction.user.id);
        if (!registered) {
            return interaction.reply({ content: '❌ You must use `/start` to begin your journey before you can view your profile!', ephemeral: true });
        }
        // TODO: Implement profile logic
    }
};
