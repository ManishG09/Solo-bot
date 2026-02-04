require('dotenv').config();
const { REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');

const config = require('../config');

const commands = [];
const commandsPath = path.join(__dirname, '../commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    if ('slashData' in command) {
        commands.push(command.slashData.toJSON());
    }
}

const rest = new REST({ version: '10' }).setToken(config.discordToken);

(async () => {
    try {
        console.log(`Started refreshing ${commands.length} application (/) commands.`);

        // DEBUG: Log command names
        console.log('Commands to deploy:', commands.map(c => c.name).join(', '));

        // DEBUG: Check dev command specifically
        const devCmd = commands.find(c => c.name === 'dev');
        if (devCmd) {
            console.log('Dev Command Found. Subcommands:', devCmd.options.map(o => o.name).join(', '));
        } else {
            console.log('CRITICAL: Dev command NOT found in loading list!');
        }

        // Force Global Commands as requested
        console.log('🌍 Registering GLOBAL commands (takes ~1 hour to propagate to all servers).');
        const data = await rest.put(
            Routes.applicationCommands(config.clientId),
            { body: commands },
        );
        console.log(`Successfully reloaded ${data.length} GLOBAL application (/) commands.`);

    } catch (error) {
        console.error('Registration Failed:', error);
    }
})();
