const { registerUser } = require('../services/userService');
const { EmbedBuilder } = require('discord.js');
const User = require('../models/User');

module.exports = {
    name: 'start',
    description: 'Begin your journey as a Hunter!',
    async execute(ctx) {
        const { userId, user, reply } = ctx;
        const existingUser = await User.findOne({ userId });

        if (existingUser) {
            return reply({
                content: '❌ You have already started your journey!',
                ephemeral: true
            });
        }

        try {
            const dbUser = await registerUser(user);
            const starter = dbUser.hunters[0];

            const welcomeEmbed = new EmbedBuilder()
                .setTitle('🎮 Welcome to Solo Leveling RPG!')
                .setDescription(`You received your first hunter: **${starter.name}** (${starter.rarity}) - Level 1`)
                .addFields(
                    { name: 'Getting Started', value: '• Use `/hunt` to battle monsters\n• Earn XP and gold from battles\n• Level up your hunters\n• Collect more hunters from `/shop`' },
                    { name: 'New Player Bonus', value: '🎁 20 hunts per day (for 24 hours)\n💰 100 starting gold' }
                )
                .setThumbnail(user.displayAvatarURL?.() || null)
                .setColor('#0099ff')
                .setFooter({ text: 'Use /help for the full command list.' });

            await reply({ embeds: [welcomeEmbed] });
        } catch (error) {
            console.error(error);
            await reply({
                content: '❌ An error occurred while starting your journey. Please try again later.',
                ephemeral: true
            });
        }
    }
};
