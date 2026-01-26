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

const { checkRegistration } = require('./utils/validators');

/**
 * Shared Command Handler
 * Normalizes context and enforces registration gatekeeping
 */
const handleCommand = async (command, input, args = []) => {
    const isInteraction = input.isChatInputCommand?.() || input.isCommand?.();

    const ctx = {
        userId: isInteraction ? input.user.id : input.author.id,
        user: isInteraction ? input.user : input.author,
        guildId: input.guildId,
        args: args,
        input: input,
        isInteraction,
        reply: async (payload) => {
            if (isInteraction) {
                if (input.replied || input.deferred) {
                    return await input.followUp(payload);
                }
                return await input.reply(payload);
            } else {
                // message.channel.send behavior via bot.reply normalization
                return await input.reply(payload);
            }
        }
    };

    // Registration Gatekeeper (Block all except /start or !start)
    if (command.name !== 'start') {
        const registered = await checkRegistration(ctx);
        if (!registered) return;
    }

    try {
        await command.execute(ctx);
    } catch (error) {
        console.error(`Error executing command ${command.name}:`, error);
        const errorMsg = '❌ There was an error while executing this command!';

        if (isInteraction) {
            if (input.replied || input.deferred) {
                await input.followUp({ content: errorMsg, ephemeral: true });
            } else {
                await input.reply({ content: errorMsg, ephemeral: true });
            }
        } else {
            await input.reply(errorMsg);
        }
    }
};

// interactionCreate Listener (Slash Commands)
client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    await handleCommand(command, interaction);
});

// messageCreate Listener (Prefix Commands)
client.on('messageCreate', async message => {
    if (!message.content.startsWith(prefix) || message.author.bot) return;

    const args = message.content.slice(prefix.length).trim().split(/ +/);
    const commandName = args.shift().toLowerCase();

    const command = client.commands.get(commandName);
    if (!command) return;

    await handleCommand(command, message, args);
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
