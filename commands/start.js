const { registerUser } = require('../services/userService');
const { EmbedBuilder } = require('discord.js');
const User = require('../models/User');

module.exports = {
    name: 'start',
    description: 'Begin your journey as a Hunter!',
    async execute(interaction) {
        const existingUser = await User.findOne({ userId: interaction.user.id });

        if (existingUser) {
            return interaction.reply({
                content: '❌ You have already started your journey!',
                ephemeral: true
            });
        }

        try {
            const user = await registerUser(interaction.user);
            const starter = user.hunters[0];

            const welcomeEmbed = new EmbedBuilder()
                .setTitle('🎮 Welcome to Solo Leveling RPG!')
                .setDescription(`You received your first hunter: **${starter.name}** (${starter.rarity}) - Level 1`)
                .addFields(
                    { name: 'Getting Started', value: '• Use `/hunt` to battle monsters\n• Earn XP and gold from battles\n• Level up your hunters\n• Collect more hunters from `/shop`' },
                    { name: 'New Player Bonus', value: '🎁 20 hunts per day (for 24 hours)\n💰 100 starting gold' }
                )
                .setThumbnail(interaction.user.displayAvatarURL())
                .setColor('#0099ff')
                .setFooter({ text: 'Use /help for the full command list.' });

            await interaction.reply({ embeds: [welcomeEmbed] });
        } catch (error) {
            console.error(error);
            await interaction.reply({
                content: '❌ An error occurred while starting your journey. Please try again later.',
                ephemeral: true
            });
        }
    }
};
