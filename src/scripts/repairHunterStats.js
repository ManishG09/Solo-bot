const { connectDB } = require('../config/database');
const User = require('../models/User');
const Hunter = require('../models/Hunter'); // If we have templates here, or maybe templates are static?
// discord_rpg_spec.md says Hunter Templates are Static Data.
// In `userService.js`, we probably look up templates.
// I'll assume I can just use a simple formula for now or need to check how they are created.

// Formula from Spec:
// maxHp: baseHP + (level * 15)
// attack: baseAtk + (level * 3)
// defense: baseDef + (level * 2)
// speed: baseSpeed + (level * 1)
// specialPower: baseSP + (level * 2)

// But we need Base Stats.
// If Base Stats aren't stored on the hunter instance, we need to lookup the template.
// `User.js` hunter schema DOES NOT store base stats, only `maxHp` etc.
// And `hunterId` string effectively links to template.


const CONSTANTS = require('../utils/constants');

// Stat Gain constants (from constants.js or hardcoded if necessary)
const GAINS = {
    HP: 15, ATK: 3, DEF: 2, SPD: 1, SP: 2
};

async function repairHunterStats() {
    try {
        await connectDB();
        console.log('Connected to DB for Repair...');

        // 1. Load All Hunter Templates for lookup
        const templates = await Hunter.find({});
        const templateMap = new Map();
        templates.forEach(t => templateMap.set(t.hunterId, t));

        // Also map by name just in case
        const nameMap = new Map();
        templates.forEach(t => nameMap.set(t.name, t));

        console.log(`Loaded ${templates.length} hunter templates.`);

        // 2. Scan Users
        const users = await User.find({});
        let fixedCount = 0;

        for (const user of users) {
            let modified = false;

            for (const hunter of user.hunters) {
                // Check if broken (missing maxHp or NaN)
                if (!hunter.maxHp || isNaN(hunter.maxHp) || !hunter.attack || isNaN(hunter.attack)) {

                    console.log(`[Repair] Fixing hunter ${hunter.name} for user ${user.username}...`);

                    // Find Template
                    let template = templateMap.get(hunter.hunterId);
                    if (!template) template = nameMap.get(hunter.name);

                    if (!template) {
                        console.warn(`⚠️ Could not find template for hunter: ${hunter.name} (ID: ${hunter.hunterId}). Skipping.`);
                        continue;
                    }

                    // Calculate Stats based on Level
                    // Formula: Base + (Level - 1) * Gain  (Assuming level 1 is base)
                    // If level is 1, it's just base.
                    const level = hunter.level || 1;
                    const levelsGained = Math.max(0, level - 1);

                    hunter.maxHp = template.baseHp + (levelsGained * GAINS.HP);
                    hunter.attack = template.baseAtk + (levelsGained * GAINS.ATK);
                    hunter.defense = template.baseDef + (levelsGained * GAINS.DEF);
                    hunter.speed = template.baseSpeed + (levelsGained * GAINS.SPD);
                    hunter.specialPower = template.baseSpecialPower + (levelsGained * GAINS.SP);

                    if (!hunter.specialAbility && template.specialAbility) {
                        hunter.specialAbility = template.specialAbility;
                    }

                    modified = true;
                }
            }

            if (modified) {
                await user.save();
                console.log(`✅ Saved fixes for ${user.username}`);
                fixedCount++;
            }
        }

        console.log(`Repair Complete. Fixed ${fixedCount} users.`);
        process.exit(0);

    } catch (error) {
        console.error('Repair failed:', error);
        process.exit(1);
    }
}

repairHunterStats();
