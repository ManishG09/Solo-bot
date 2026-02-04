const { connectDB } = require('../config/database');
const config = require('../config');
const User = require('../models/User');

/**
 * Migration script to fix hunterId from string to number
 */

async function migrateHunterIds() {
    try {
        if (!config.mongoUri || config.mongoUri.includes('your_')) {
            console.warn('⚠️ Skipping migration: MONGODB_URI is not set or is still a placeholder.');
            process.exit(0);
        }

        await connectDB();
        console.log('Connected to MongoDB for migration...');

        // Get all users
        const users = await User.find({});
        console.log(`Found ${users.length} users to migrate`);

        // Mapping for string slugs to numeric IDs
        const slugMap = {
            'hunter_forest_wolf': 1,
            'hunter_rock_golem': 2,
            'hunter_ember_sprite': 3,
            'hunter_frost_fox': 4,
            'hunter_shadow_bat': 5,
            'hunter_thunder_lion': 6,
            'hunter_aqua_serpent': 7,
            'hunter_magma_titan': 8,
            'hunter_celestial_phoenix': 9,
            'hunter_void_dragon': 10
        };

        const getNumericId = (id) => {
            if (typeof id === 'number') return id;
            if (typeof id !== 'string') return 1;

            // Try slug mapping first
            if (slugMap[id]) return slugMap[id];

            // Try extracting numbers
            const match = id.match(/\d+/);
            if (match) return parseInt(match[0]);

            return 1; // Default
        };

        for (const user of users) {
            let modified = false;

            // Fix activeHunterId
            const curActive = user.activeHunterId;
            const newActive = getNumericId(curActive);
            if (curActive !== newActive) {
                user.activeHunterId = newActive;
                modified = true;
                console.log(`Fixed activeHunterId for user ${user.username}: ${curActive} -> ${newActive}`);
            }

            // Fix hunter IDs in hunters array
            for (const hunter of user.hunters) {
                const curId = hunter.hunterId;
                const newId = getNumericId(curId);
                if (curId !== newId) {
                    hunter.hunterId = newId;
                    modified = true;
                    console.log(`Fixed hunterId for ${hunter.name} (User: ${user.username}): ${curId} -> ${newId}`);
                }
            }

            if (modified) {
                await user.save();
                console.log(`✅ Migrated user: ${user.username}`);
            }
        }

        console.log('✅ Migration completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error during migration:', error);
        process.exit(1);
    }
}

migrateHunterIds();
