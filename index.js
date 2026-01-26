const { validateEnv } = require('./utils/envCheck');
const dns = require('dns');

// Force Google DNS for SRV resolution
dns.setServers(['8.8.8.8', '8.8.4.4']);

validateEnv(); // Validate environment variables before anything else

const { connectDB } = require('./config/database');
const config = require('./config');
const fs = require('fs');
const path = require('path');
const { Client, Collection, GatewayIntentBits } = require('discord.js');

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
const prefix = config.prefix;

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
connectDB();

const { checkRegistration } = require('./utils/validators');

const { MessageFlags } = require('discord.js');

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
                // Handle ephemeral deprecation: map to flags
                if (payload.ephemeral) {
                    payload.flags = [MessageFlags.Ephemeral];
                    delete payload.ephemeral;
                }

                if (input.replied || input.deferred) {
                    return await input.followUp(payload);
                }
                return await input.reply(payload);
            } else {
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
                await input.followUp({ content: errorMsg, flags: [MessageFlags.Ephemeral] });
            } else {
                await input.reply({ content: errorMsg, flags: [MessageFlags.Ephemeral] });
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

client.once('clientReady', async () => {
    console.log(`✅ Success: Logged in as ${client.user.tag}`);
    console.log(`📦 Commands loaded: ${client.commands.size}`);
    console.log(`🤖 Default Prefix: ${prefix}`);

    // Set bot activity
    client.user.setActivity('/help | Solo Leveling RPG', { type: 'PLAYING' });

    // Initialize cache
    try {
        const cacheService = require('./services/cacheService');
        await cacheService.refresh();
        console.log('✅ Cache initialized successfully');
    } catch (error) {
        console.error('⚠️ Warning: Cache initialization failed:', error.message);
    }
});

// Global error handlers
process.on('unhandledRejection', (error) => {
    console.error('❌ Unhandled promise rejection:', error);
});

process.on('uncaughtException', (error) => {
    console.error('❌ Uncaught exception:', error);
    process.exit(1);
});

// Log In
const token = config.discordToken;
client.login(token);
