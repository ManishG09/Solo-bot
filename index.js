require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client, Collection, GatewayIntentBits, EmbedBuilder } = require('discord.js');
const mongoose = require('mongoose');

// Initialize Client
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

// Command Collection
client.commands = new Collection();
const prefix = process.env.PREFIX || '!';

// Load Commands
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    if ('name' in command && 'execute' in command) {
        client.commands.set(command.name, command);
    }
}

// Database Connection
const mongoUri = process.env.MONGODB_URI;
if (mongoUri && !mongoUri.includes('your_')) {
    mongoose.connect(mongoUri)
        .then(() => console.log('Connected to MongoDB'))
        .catch(err => console.error('MongoDB connection error:', err));
} else {
    console.warn('⚠️ MONGODB_URI not set or placeholder. Database features may not work.');
}

// interactionCreate Listener (Slash Commands)
client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    try {
        await command.execute(interaction);
    } catch (error) {
        console.error(error);
        const content = '❌ There was an error while executing this command!';
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ content, ephemeral: true });
        } else {
            await interaction.reply({ content, ephemeral: true });
        }
    }
});

// messageCreate Listener (Prefix Commands)
client.on('messageCreate', async message => {
    if (!message.content.startsWith(prefix) || message.author.bot) return;

    const args = message.content.slice(prefix.length).trim().split(/ +/);
    const commandName = args.shift().toLowerCase();

    const command = client.commands.get(commandName);
    if (!command) return;

    // Normalize message to match interaction-like structure for the command.execute
    // This allows the same logic to work for both if written carefully.
    // For MVP, we pass the raw message, but suggest commands check the type.
    try {
        // Add a helper to the message to mimic interaction.reply if needed
        if (!message.reply_interaction) {
            message.reply_interaction = (content) => message.reply(content);
        }
        await command.execute(message, args);
    } catch (error) {
        console.error(error);
        message.reply('❌ There was an error while executing this command!');
    }
});

client.once('ready', () => {
    console.log(`Ready! Logged in as ${client.user.tag}`);
    console.log(`Commands loaded: ${client.commands.size}`);
    console.log(`Default Prefix: ${prefix}`);
});

// Log In
const token = process.env.DISCORD_TOKEN;
if (token && !token.includes('your_')) {
    client.login(token);
} else {
    console.error('❌ DISCORD_TOKEN is missing or a placeholder. Bot cannot start.');
}
