/**
 * Environment Validation Utility
 */

const requiredVars = ['DISCORD_TOKEN', 'MONGODB_URI', 'GUILD_ID'];

const validateEnv = () => {
    let missing = false;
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
};

module.exports = { validateEnv };
