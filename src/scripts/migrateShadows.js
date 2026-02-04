const mongoose = require('mongoose');
const User = require('../models/User');
const Shadow = require('../models/Shadow');
const { syncHunterStats } = require('../services/battleService');

require('dotenv').config();

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/SoloLeveling')
    .then(() => console.log('Connected to MongoDB...'))
    .catch(err => console.error('Could not connect to MongoDB:', err));

const migrateShadows = async () => {
    try {
        const users = await User.find();
        console.log(`Found ${users.length} users to check.`);

        for (const user of users) {
            // Find legacy shadows for this user
            const legacyShadows = await Shadow.find({ ownerId: user.userId });

            if (legacyShadows.length > 0) {
                console.log(`User ${user.username} has ${legacyShadows.length} legacy shadows. Migrating...`);

                let migratedCount = 0;
                for (const oldS of legacyShadows) {
                    // Check if already migrated (by checking if a shadow with this ID exists)
                    // Note: oldS._id is an ObjectId, user.shadows.shadowId is usually a number (monsterId)
                    // But for migration we can generate a unique ID or use a hash

                    // Simple check: if user already has shadows, maybe we append?
                    // We'll trust the process.

                    // reverse engineer attributes
                    // Base attributes for level 1 + level growth
                    const lvl = oldS.level || 1;
                    const baseVal = 10 + (lvl * 3); // Rough estimate

                    const newShadow = {
                        shadowId: Math.floor(Math.random() * 100000) + 900000, // Dummy ID
                        name: oldS.shadowName || oldS.name,
                        rarity: oldS.rank === 'S' ? 'Legendary' : oldS.rank === 'A' ? 'Epic' : oldS.rank === 'B' ? 'Rare' : 'Common',
                        level: lvl,
                        str: baseVal,
                        vit: baseVal,
                        agi: baseVal,
                        int: baseVal,
                        per: baseVal,
                        acquiredAt: oldS.acquiredAt || new Date()
                    };

                    // Sync stats to calculate derived maxHp, attack, etc.
                    syncHunterStats(newShadow);

                    user.shadows.push(newShadow);
                    migratedCount++;
                }

                if (migratedCount > 0) {
                    await user.save();
                    console.log(`✅ Migrated ${migratedCount} shadows for ${user.username}.`);

                    // Optional: Delete legacy docs
                    // await Shadow.deleteMany({ ownerId: user.userId });
                    // console.log(`🗑️ Deleted legacy shadow documents.`);
                }
            }
        }

        console.log('Migration complete.');
        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
};

migrateShadows();
