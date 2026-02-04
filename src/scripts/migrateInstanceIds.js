/**
 * Migration: Assign Instance IDs
 * Fixes hunters missing the instanceId field.
 */

require('dotenv').config();
const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']); // Fix DNS for Atlas

const mongoose = require('mongoose');
const User = require('../models/User');
const { generateInstanceId } = require('../utils/id');

async function migrate() {
    console.log('???? Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('??? Connected');

    const users = await User.find({ 'hunters.instanceId': { $exists: false } });
    console.log(`???? Found ${users.length} users with potentially missing instanceIds`);

    for (const user of users) {
        let updated = false;
        user.hunters.forEach((hunter, index) => {
            if (!hunter.instanceId) {
                // Generate a unique-ish ID
                hunter.instanceId = generateInstanceId();
                updated = true;
            }
        });

        if (updated) {
            // Also ensure activeHunterId is set if it was null but hunters exist
            if (!user.activeHunterId && user.hunters.length > 0) {
                user.activeHunterId = user.hunters[0].instanceId;
            }
            await user.save();
            console.log(`??? Updated user ${user.username} (${user.userId})`);
        }
    }

    // Special check for users who HAVE instanceIds but activeHunterId is still using templateId
    const allUsers = await User.find({});
    for (const user of allUsers) {
        const activeHunter = user.hunters.find(h => h.instanceId === user.activeHunterId);
        if (!activeHunter && user.activeHunterId && user.hunters.length > 0) {
            // Probably using template ID, fix it to use the first matching instanceId
            const match = user.hunters.find(h => h.hunterId === user.activeHunterId);
            if (match) {
                user.activeHunterId = match.instanceId;
                await user.save();
                console.log(`???? Fixed activeHunterId for ${user.username}`);
            }
        }
    }

    console.log('???? Migration complete');
    process.exit(0);
}

migrate().catch(err => {
    console.error('??? Migration failed:', err);
    process.exit(1);
});


