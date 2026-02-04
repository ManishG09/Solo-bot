const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env'), override: true });

/**
 * Centralized Configuration
 */

module.exports = {
    discordToken: process.env.DISCORD_TOKEN,
    clientId: process.env.CLIENT_ID,
    mongoUri: process.env.MONGODB_URI,
    guildId: process.env.GUILD_ID,
    prefix: process.env.PREFIX || '!',
    botOwnerId: process.env.BOT_OWNER_ID,
    dbName: 'SoloLeveling'
};

