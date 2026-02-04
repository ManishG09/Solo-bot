const { Client, Collection, GatewayIntentBits } = require('discord.js');

const createClient = () => {
    const client = new Client({
        intents: [
            GatewayIntentBits.Guilds,
            GatewayIntentBits.GuildMessages,
            GatewayIntentBits.MessageContent
        ]
    });

    client.commands = new Collection();
    return client;
};

module.exports = { createClient };
