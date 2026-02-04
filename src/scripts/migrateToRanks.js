const { connectDB } = require('../config/database');
const config = require('../config');
const User = require('../models/User');

/**
 * Migration Script: Level -> Rank & Stat Initialization
 * Maps existing player levels to Ranks E-S and initializes stats JSON.
 */

const getRankFromLevel = (level) => {
    if (level >= 50) return 'S';
    if (level >= 40) return 'A';
    if (level >= 30) return 'B';
    if (level >= 20) return 'C';
    if (level >= 10) return 'D';
    return 'E';
};

async function migrateToRanks() {
    try {
        if (!config.mongoUri || config.mongoUri.includes('your_')) {
            console.warn('⚠️ Skipping migration: MONGODB_URI is not set.');
            process.exit(0);
        }

        await connectDB();
        console.log('Connected to MongoDB for Rank Migration...');

        const users = await User.find({});
        console.log(`Found ${users.length} users to migrate.`);

        for (const user of users) {
            let modified = false;

            // 1. Assign Rank based on Level
            const newRank = getRankFromLevel(user.level);
            if (!user.rank || user.rank !== newRank) {
                user.rank = newRank;
                modified = true;
                console.log(`[${user.username}] Assigned Rank ${newRank} (Level ${user.level})`);
            }

            // 2. Initialize Stats if missing
            if (!user.stats || !user.stats.strength) {
                // Initialize based on level (basic formula: 10 base + level points)
                const totalPoints = 50 + (user.level * 3); // Example distribution
                const split = Math.floor(totalPoints / 5);

                user.stats = {
                    strength: split,
                    agility: split,
                    intelligence: split,
                    vitality: split,
                    perception: split + (totalPoints % 5)
                };
                modified = true;
                console.log(`[${user.username}] Initialized Stats: ${JSON.stringify(user.stats)}`);
            }

            // 3. Initialize Job/Title
            if (!user.jobClass) {
                user.jobClass = 'None';
                modified = true;
            }
            if (!user.title) {
                user.title = 'None';
                modified = true;
            }

            if (modified) {
                await user.save();
                console.log(`✅ Saved updates for ${user.username}`);
            }
        }

        console.log('✅ Migration to Rank System complete!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error during migration:', error);
        process.exit(1);
    }
}

migrateToRanks();
