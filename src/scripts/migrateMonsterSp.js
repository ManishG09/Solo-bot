/**
 * Migration: Set Monster SP Costs
 * Updates existing monsters to have a default special ability mana cost.
 */

require('dotenv').config();
const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']); // Fix DNS for Atlas

const mongoose = require('mongoose');
const Monster = require('../models/Monster');

async function migrate() {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected');

    const result = await Monster.updateMany(
        { 'specialAbility.spCost': { $exists: false } },
        { $set: { 'specialAbility.spCost': 10 } }
    );

    console.log(`✅ Updated ${result.modifiedCount} monsters with default SP cost.`);

    // Also check if any existing specialAbilities are null/empty and give them a basic one if needed
    const all = await Monster.find({});
    let individualUpdates = 0;
    for (const mob of all) {
        if (!mob.specialAbility || !mob.specialAbility.name) {
            mob.specialAbility = {
                name: 'Basic Strike',
                procRate: 0.10,
                damageMultiplier: 1.5,
                spCost: 10
            };
            await mob.save();
            individualUpdates++;
        }
    }

    if (individualUpdates > 0) {
        console.log(`🔧 Repaired ${individualUpdates} monsters with missing ability details.`);
    }

    console.log('🏁 Migration complete');
    process.exit(0);
}

migrate().catch(err => {
    console.error('❌ Migration failed:', err);
    process.exit(1);
});
