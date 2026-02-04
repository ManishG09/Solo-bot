const { connectDB } = require('../config/database');
const User = require('../models/User');
const Hunter = require('../models/Hunter');

const GAINS = {
    HP: 15,
    ATK: 3,
    DEF: 2,
    SPD: 1,
    SP: 2
};

async function resyncHunterStats() {
    try {
        await connectDB();
        console.log('Connected to DB for hunter resync.');

        const templates = await Hunter.find({});
        const templateMap = new Map();
        templates.forEach(t => templateMap.set(t.hunterId, t));

        const users = await User.find({});
        let updatedUsers = 0;
        let updatedHunters = 0;

        for (const user of users) {
            let modified = false;

            for (const hunter of user.hunters) {
                const template = templateMap.get(hunter.hunterId);
                if (!template) continue;

                const level = hunter.level || 1;
                const levelsGained = Math.max(0, level - 1);

                const nextMaxHp = template.baseHp + (levelsGained * GAINS.HP);
                const nextAttack = template.baseAtk + (levelsGained * GAINS.ATK);
                const nextDefense = template.baseDef + (levelsGained * GAINS.DEF);
                const nextSpeed = template.baseSpeed + (levelsGained * GAINS.SPD);
                const nextSp = template.baseSpecialPower + (levelsGained * GAINS.SP);

                if (hunter.maxHp !== nextMaxHp || hunter.attack !== nextAttack || hunter.defense !== nextDefense ||
                    hunter.speed !== nextSpeed || hunter.specialPower !== nextSp) {
                    hunter.maxHp = nextMaxHp;
                    hunter.attack = nextAttack;
                    hunter.defense = nextDefense;
                    hunter.speed = nextSpeed;
                    hunter.specialPower = nextSp;
                    modified = true;
                    updatedHunters++;
                }
            }

            if (modified) {
                await user.save();
                updatedUsers++;
            }
        }

        console.log(`Resync complete. Updated users: ${updatedUsers}. Updated hunters: ${updatedHunters}.`);
        process.exit(0);
    } catch (error) {
        console.error('Resync failed:', error);
        process.exit(1);
    }
}

resyncHunterStats();
