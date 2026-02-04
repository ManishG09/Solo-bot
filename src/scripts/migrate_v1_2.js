const mongoose = require('mongoose');
const path = require('path');
const { connectDB } = require('../config/database');

// Configuration is handled inside config/database and config/index
// which already includes the DNS fixes.

const rarityMap = {
    'Common': 'Common',
    'Rare': 'Rare',
    'SR': 'Epic',      // Old SR (1.25x) -> New Epic (1.40x)
    'SSR': 'SR',       // Old SSR (1.40x) -> New SR (1.60x)
    'UR': 'SR'         // Old UR (1.60x) -> New SR (1.60x)
};

async function migrate() {
    console.log('🔄 Starting ANTIGRAVITY CORE v1.2 Migration...');

    try {
        console.log(`📡 Connecting to MongoDB using application config...`);
        await connectDB();
        console.log('✅ Connected to MongoDB successfully.');

        const db = mongoose.connection.db;

        // 1. Migrate Hunter Templates (Master Collection)
        console.log('🔍 Fetching hunter templates (raw)...');
        const hunterCollection = db.collection('hunters');
        const templates = await hunterCollection.find({}).toArray();
        console.log(`📋 Found ${templates.length} hunter templates. Migrating...`);
        let templatesUpdated = 0;

        for (const t of templates) {
            const newRarity = rarityMap[t.rarity];
            if (newRarity && newRarity !== t.rarity) {
                let newStars = 2;
                if (newRarity === 'SR') newStars = 5;
                else if (newRarity === 'Epic') newStars = 4;
                else if (newRarity === 'Rare') newStars = 3;

                await hunterCollection.updateOne(
                    { _id: t._id },
                    { $set: { rarity: newRarity, stars: newStars } }
                );
                templatesUpdated++;
                process.stdout.write(`.`);
            }
        }
        console.log(`\n✅ Updated ${templatesUpdated} hunter templates.`);

        // 2. Migrate User Documents
        console.log('🔍 Fetching users (raw)...');
        const userCollection = db.collection('users');
        const users = await userCollection.find({}).toArray();
        console.log(`👥 Found ${users.length} users. Migrating...`);
        let usersUpdated = 0;

        for (const user of users) {
            let userChanged = false;
            let updates = {};

            if (user.bankedXp === undefined) {
                updates.bankedXp = 0;
                userChanged = true;
            }
            if (user.pullsSinceSR === undefined) {
                updates.pullsSinceSR = 0;
                userChanged = true;
            }

            // Migrate hunters in inventory
            if (user.hunters && user.hunters.length > 0) {
                const newHunters = user.hunters.map(h => {
                    const newRarity = rarityMap[h.rarity];
                    if (newRarity && newRarity !== h.rarity) {
                        let newStars = 2;
                        if (newRarity === 'SR') newStars = 5;
                        else if (newRarity === 'Epic') newStars = 4;
                        else if (newRarity === 'Rare') newStars = 3;

                        userChanged = true;
                        return { ...h, rarity: newRarity, stars: newStars };
                    }
                    return h;
                });
                if (userChanged) updates.hunters = newHunters;
            }

            if (userChanged) {
                await userCollection.updateOne({ _id: user._id }, { $set: updates });
                usersUpdated++;
                process.stdout.write(`.`);
            }
        }
        console.log(`\n✅ Updated ${usersUpdated} users.`);

        console.log('\n🎉 Migration Successfully Completed!');
        process.exit(0);

    } catch (error) {
        console.error('\n❌ Migration Failed!');
        console.error('Error:', error);
        process.exit(1);
    }
}

migrate();
