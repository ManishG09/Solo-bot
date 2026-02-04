const mongoose = require('mongoose');
const User = require('../models/User');
const Skill = require('../models/Skill');
const { connectDB } = require('../config/database');

async function migrateAllHunters() {
    try {
        await connectDB();
        console.log('📦 Connected to MongoDB');

        const users = await User.find({});
        console.log(`🔍 Found ${users.length} users\n`);

        let stats = { hunters: 0, migrated: 0 };

        for (const user of users) {
            let userModified = false;
            for (const hunter of user.hunters) {
                stats.hunters++;
                const status = await user.migrateHunterToNewSkillSystem(hunter);
                if (status) {
                    stats.migrated++;
                    userModified = true;
                    console.log(`✅ Migrated ${hunter.name} (Lv${hunter.level} ${hunter.jobClass})`);
                }
            }
            if (userModified) await user.save();
        }

        console.log('\n📊 Migration Summary:');
        console.log(`   Total Hunters: ${stats.hunters}`);
        console.log(`   ✅ Migrated: ${stats.migrated}`);
        process.exit(0);
    } catch (error) {
        console.error('❌ Migration error:', error);
        process.exit(1);
    }
}

migrateAllHunters();
