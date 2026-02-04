const dns = require('dns');
const config = require('../config');
const { validateEnv } = require('../utils/envCheck');
const { connectDB } = require('../config/database');
const { createClient } = require('./client');
const { loadCommands, registerHandlers } = require('./router');
const logger = require('../utils/logger');

const bootstrap = async () => {
    // Force Google DNS for SRV resolution
    dns.setServers(['8.8.8.8', '8.8.4.4']);

    validateEnv();

    await connectDB();

    const client = createClient();
    loadCommands(client);
    registerHandlers(client, config);

    client.once('ready', async () => {
        logger.info('Success: Logged in as %s', client.user.tag);
        logger.info('Guilds: %s', client.guilds.cache.map(g => `${g.name} (${g.id})`).join(', ') || 'None');
        logger.info('Commands loaded: %s', client.commands.size);
        logger.info('Default Prefix: %s', config.prefix);

        client.user.setActivity('/help | Solo Leveling RPG', { type: 'PLAYING' });

        // Initialize cache
        try {
            const cacheService = require('../services/cacheService');
            await cacheService.refresh();
            logger.info('Cache initialized successfully');
        } catch (error) {
            logger.warn('Warning: Cache initialization failed: %s', error.message);
        }

        // Load signature skills
        try {
            const skillService = require('../services/skillService');
            skillService.loadSkills();
        } catch (error) {
            logger.warn('Warning: Skill loading failed: %s', error.message);
        }
    });

    const token = config.discordToken;
    await client.login(token);
};

module.exports = { bootstrap };
