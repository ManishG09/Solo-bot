const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Hunter = require('../models/Hunter');
const Monster = require('../models/Monster');
const User = require('../models/User');
const dns = require('dns');

// Force Google DNS for SRV resolution
dns.setServers(['8.8.8.8', '8.8.4.4']);

dotenv.config();

const migrate = async () => {
    try {
        const uri = process.env.MONGODB_URI;
        if (!uri) throw new Error('MONGODB_URI is undefined. Check .env file.');
        console.log('Connecting to:', uri.split('@')[1] || 'Hidden URI'); // Log domain part only

        await mongoose.connect(uri);
        console.log('✅ Connected to MongoDB');

        // 1. Migrate Hunters (Templates)
        const hunters = await Hunter.find({});
        console.log(`🔍 Found ${hunters.length} Hunter templates.`);

        for (const h of hunters) {
            let changed = false;

            // Update Special Ability structure
            if (!h.specialAbility || !h.specialAbility.type || !h.specialAbility.value) {
                const oldSpecial = h.specialAbility || {};
                h.specialAbility = {
                    name: oldSpecial.name || 'Power Strike',
                    description: oldSpecial.description || 'Deals damage.',
                    type: oldSpecial.type || 'single_damage',
                    value: oldSpecial.value || (oldSpecial.damageMultiplier ? oldSpecial.damageMultiplier * 100 : 150),
                    target: oldSpecial.target || 'single_enemy',
                    duration: oldSpecial.duration || 0,
                    spCost: oldSpecial.spCost || 100
                };
                changed = true;
            }

            // Add Passive
            if (!h.passive || !h.passive.effect || !h.passive.value) {
                const oldPassive = h.passive || {};
                h.passive = {
                    name: oldPassive.name || 'Determination',
                    description: oldPassive.description || 'Increases Attack by 5%.',
                    effect: oldPassive.effect || 'atk_boost_5',
                    value: oldPassive.value || 5
                };
                changed = true;
            }

            // Assign Class
            if (!h.jobClass || h.jobClass === 'Fighter') {
                if (['Fire', 'Light'].includes(h.type)) h.jobClass = 'Mage';
                else if (['Dark', 'Wind'].includes(h.type)) h.jobClass = 'Assassin';
                else if (h.type === 'Nature') h.jobClass = 'Tank';
                else h.jobClass = 'Fighter';
                changed = true;
            }

            if (changed) {
                await h.save();
                console.log(`Updated Hunter Template: ${h.name} (${h.jobClass})`);
            }
        }

        // 2. Migrate User Hunters (Active Instances)
        const users = await User.find({});
        console.log(`🔍 Found ${users.length} Users.`);

        for (const u of users) {
            let userChanged = false;
            for (const h of u.hunters) {
                // Add Mana Stats
                h.manaMax = 100;
                h.mana = 0;

                // Update Special (Instance)
                if (!h.specialAbility || !h.specialAbility.type) {
                    h.specialAbility = {
                        name: h.specialAbility?.name || 'Slash',
                        description: h.specialAbility?.description || 'Basic Attack',
                        type: 'single_damage',
                        value: 150,
                        target: 'single_enemy',
                        spCost: 100
                    };
                }

                // Match with template for missing special/passive data
                const template = await Hunter.findOne({ hunterId: h.hunterId });
                if (template) {
                    // Update Special Ability
                    if (!h.specialAbility || !h.specialAbility.type) {
                        h.specialAbility = {
                            name: template.specialAbility.name,
                            description: template.specialAbility.description,
                            type: template.specialAbility.type,
                            value: template.specialAbility.value,
                            target: template.specialAbility.target,
                            duration: template.specialAbility.duration,
                            spCost: template.specialAbility.spCost || 100
                        };
                    }
                    if (!h.jobClass || h.jobClass === 'Fighter') {
                        h.jobClass = template.jobClass || 'Fighter';
                    }
                }

                // Add Passive (Instance)
                if (!h.passive || !h.passive.effect) {
                    h.passive = {
                        name: template ? template.passive.name : 'Determination',
                        description: template ? template.passive.description : 'Increases Attack by 5%.',
                        effect: template ? template.passive.effect : 'atk_boost_5',
                        value: template ? template.passive.value : 5
                    };
                }
                userChanged = true;
            }
            if (userChanged) {
                u.markModified('hunters');
                try {
                    await u.save();
                    console.log(`Updated User: ${u.username}`);
                } catch (err) {
                    console.error(`❌ Failed to save User ${u.username}:`);
                    if (err.name === 'ValidationError') {
                        for (let field in err.errors) {
                            console.error(`  - ${field}: ${err.errors[field].message}`);
                        }
                    } else {
                        console.error(err);
                    }
                }
            }
        }

        // 3. Migrate Monsters
        const monsters = await Monster.find({});
        console.log(`🔍 Found ${monsters.length} Monsters.`);

        for (const m of monsters) {
            let changed = false;

            if (!m.manaMax) {
                m.manaMax = 100;
                changed = true;
            }

            if (!m.passive) {
                m.passive = {
                    name: 'Wild Instinct',
                    description: 'Slightly increases defense.',
                    effect: 'def_boost_5',
                    value: 5
                };
                changed = true;
            }

            if (!m.specialAbility || !m.specialAbility.type) {
                m.specialAbility = {
                    name: 'Heavy Strike',
                    description: 'Deals heavy damage.',
                    type: 'single_damage',
                    value: 150,
                    target: 'single_enemy',
                    spCost: 100
                };
                changed = true;
            }

            if (changed) {
                await m.save();
                console.log(`Updated Monster: ${m.name}`);
            }
        }

        console.log('✅ Migration Complete!');
        process.exit(0);

    } catch (error) {
        console.error('❌ Migration Failed:', error);
        process.exit(1);
    }
};

migrate();
