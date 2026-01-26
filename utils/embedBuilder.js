const { EmbedBuilder } = require('discord.js');

/**
 * Embed Builder Utility
 */

const createWelcomeEmbed = (discordUser, starter) => {
    return new EmbedBuilder()
        .setTitle('🎮 Welcome to Solo Leveling RPG!')
        .setDescription(`You received your first hunter: **${starter.name}** (${starter.rarity}) - Level 1`)
        .addFields(
            {
                name: 'Getting Started',
                value: '• Use `/hunt` to battle monsters\n• Earn XP and gold from battles\n• Level up your hunters\n• Collect more hunters from `/shop`'
            },
            {
                name: 'New Player Bonus',
                value: '🎁 20 hunts per day (for 24 hours)\n💰 100 starting gold'
            }
        )
        .setThumbnail(discordUser.displayAvatarURL?.() || null)
        .setColor('#0099ff')
        .setFooter({ text: 'Use /help for the full command list.' })
        .setTimestamp();
};

/**
 * Generic Error Embed
 */
const createErrorEmbed = (message) => {
    return new EmbedBuilder()
        .setColor('#ff0000')
        .setTitle('❌ Error')
        .setDescription(message);
};

module.exports = {
    createWelcomeEmbed,
    createErrorEmbed
};
