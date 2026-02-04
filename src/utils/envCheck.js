/**
 * Environment Validation Utility
 */

// Load environment variables first
require('dotenv').config();

const requiredVars = ['DISCORD_TOKEN', 'MONGODB_URI'];
const optionalVars = ['GUILD_ID', 'CLIENT_ID', 'PREFIX', 'BOT_OWNER_ID'];

const validateEnv = () => {
    let missing = false;

    // Check required variables
    for (const variable of requiredVars) {
        if (!process.env[variable] || process.env[variable].includes('your_')) {
            console.error(`❌ Missing ${variable} in .env file!`);
            missing = true;
        }
    }

    if (missing) {
        console.error('CRITICAL: Environment validation failed. Safe exiting...');
        process.exit(1);
    }

    // Warn about optional variables
    for (const variable of optionalVars) {
        if (!process.env[variable] || process.env[variable] === 'PENDING' || process.env[variable].includes('your_')) {
            console.warn(`⚠️  Optional: ${variable} not set (using defaults)`);
        }
    }
};

module.exports = { validateEnv };
