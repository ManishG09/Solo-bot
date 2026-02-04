const { connectDB } = require('../config/database');
const User = require('../models/User');
const Hunter = require('../models/Hunter');
const Monster = require('../models/Monster');

const DEFAULT_SP_COST = 20;

async function fix() {
    await connectDB();
    console.log('Connected to DB for SP Cost Repair...');

    // 1. Fix Monsters
    const monsters = await Monster.find({});
    for (const m of monsters) {
        if (m.specialAbility && !m.specialAbility.spCost) {
            console.log(`Fixing Monster ${m.name}...`);
            m.specialAbility.spCost = DEFAULT_SP_COST; // Default
            await m.save();
        }
    }
    console.log('Monsters fixed.');

    // 2. Fix Hunter Templates
    const hunters = await Hunter.find({});
    for (const h of hunters) {
        if (h.specialAbility && !h.specialAbility.spCost) {
            console.log(`Fixing Hunter Template ${h.name}...`);
            h.specialAbility.spCost = DEFAULT_SP_COST;
            await h.save();
        }
    }
    console.log('Hunter Templates fixed.');

    // 3. Fix Users
    const users = await User.find({});
    for (const u of users) {
        let mod = false;
        for (const h of u.hunters) {
            if (h.specialAbility && !h.specialAbility.spCost) {
                h.specialAbility.spCost = DEFAULT_SP_COST;
                mod = true;
            }
        }
        if (mod) {
            console.log(`Fixing user ${u.username}...`);
            await u.save();
        }
    }
    console.log('Users fixed.');
    process.exit(0);
}

fix();
