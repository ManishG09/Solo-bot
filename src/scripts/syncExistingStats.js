const mongoose = require('mongoose');
const User = require('../models/User');
const { syncHunterStats } = require('../services/battleService');
const { connectDB } = require('../config/database');
require('dotenv').config();

const migrateAllHunterStats = async () => {
    try {
        await connectDB();
        console.log('📡 Connected to database for stat synchronization...');

        const users = await User.find({});
        console.log(`🔍 Found ${users.length} users to check.`);

        let totalUpdated = 0;
        for (const user of users) {
            let userChanged = false;
            for (const hunter of user.hunters) {
                // Sync stats to match Antigravity Core v1.0 formula
                syncHunterStats(hunter);
                userChanged = true;
                totalUpdated++;
            }

            if (userChanged) {
                await user.save();
            }
        }

        console.log(`✅ Synchronization complete. Updated stats for ${totalUpdated} hunters across ${users.length} users.`);
        process.exit(0);
    } catch (error) {
        console.error('❌ Synchronization failed:', error);
        process.exit(1);
    }
};

migrateAllHunterStats();
