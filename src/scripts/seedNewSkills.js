const mongoose = require('mongoose');
const Skill = require('../models/Skill');
const { connectDB } = require('../config/database');

const NEW_TIER_2_AND_3_SKILLS = [
    // ===== ASSASSIN =====
    {
        skillId: 'assassin_shadow_dance',
        name: 'Shadow Dance',
        description: 'Fade into shadows, gaining massive evasion and speed.',
        requiredClass: 'Assassin',
        tier: 2,
        manaCost: 75,
        baseCooldown: 4,
        targetType: 'self',
        damageType: 'physical',
        scalingStat: 'atk',
        scalingMultiplier: 2.0,
        effects: [
            { type: 'evasion_buff', value: 0.40, duration: 3, chance: 1.0 },
            { type: 'speed_buff', value: 0.25, duration: 3, chance: 1.0 }
        ],
        element: 'Wind',
        animation: '🌿💨 {name} vanishes into the shadows!',
        emoji: '🌿',
        isActive: true
    },
    {
        skillId: 'assassin_deadly_nightshade',
        name: 'Deadly Nightshade',
        description: 'Execution technique - deals double damage if target below 30% HP.',
        requiredClass: 'Assassin',
        tier: 3,
        manaCost: 100,
        baseCooldown: 6,
        targetType: 'single_enemy',
        damageType: 'physical',
        scalingStat: 'atk',
        scalingMultiplier: 6.0,
        conditionalScaling: {
            condition: 'target_hp_below_30',
            bonusMultiplier: 6.0
        },
        effects: [
            { type: 'silence', value: 1, duration: 2, chance: 1.0 }
        ],
        element: 'Dark',
        animation: '🌑💀 {name} executes with nature\'s wrath!',
        emoji: '💀',
        isActive: true
    },

    // ===== MAGE =====
    {
        skillId: 'mage_glacial_barrier',
        name: 'Glacial Barrier',
        description: 'Conjure a protective ice shield that freezes attackers.',
        requiredClass: 'Mage',
        tier: 2,
        manaCost: 75,
        baseCooldown: 5,
        targetType: 'self',
        damageType: 'magical',
        scalingStat: 'int',
        scalingMultiplier: 1.0,
        effects: [
            { type: 'shield', value: 2.5, duration: 3, chance: 1.0 },
            { type: 'counter', value: 0.50, duration: 3, chance: 1.0 }
        ],
        element: 'Ice',
        animation: '🧊 {name} creates a frozen fortress!',
        emoji: '🧊',
        isActive: true
    },
    {
        skillId: 'mage_absolute_zero',
        name: 'Absolute Zero',
        description: 'Freeze the battlefield with devastated AOE ice damage.',
        requiredClass: 'Mage',
        tier: 3,
        manaCost: 100,
        baseCooldown: 7,
        targetType: 'all_enemies',
        damageType: 'magical',
        scalingStat: 'int',
        scalingMultiplier: 4.5,
        effects: [
            { type: 'freeze', value: 1, duration: 2, chance: 0.70 }
        ],
        element: 'Ice',
        animation: '❄️💎 {name} freezes reality itself!',
        emoji: '💎',
        isActive: true
    },

    // ===== TANKER =====
    {
        skillId: 'tanker_iron_resolve',
        name: 'Iron Resolve',
        description: 'Enter defensive stance with damage reduction and counter.',
        requiredClass: 'Tanker',
        tier: 2,
        manaCost: 75,
        baseCooldown: 4,
        targetType: 'self',
        damageType: 'physical',
        scalingStat: 'def',
        scalingMultiplier: 1.0,
        effects: [
            { type: 'damage_reduction', value: 0.50, duration: 3, chance: 1.0 },
            { type: 'counter', value: 0.75, duration: 3, chance: 1.0 }
        ],
        element: 'Earth',
        animation: '⚔️🛡️ {name} becomes an immovable object!',
        emoji: '⚔️',
        isActive: true
    },
    {
        skillId: 'tanker_bastion_of_hope',
        name: 'Bastion of Hope',
        description: 'Grant party-wide shield while redirecting damage to self.',
        requiredClass: 'Tanker',
        tier: 3,
        manaCost: 100,
        baseCooldown: 6,
        targetType: 'all_allies',
        damageType: 'physical',
        scalingStat: 'def',
        scalingMultiplier: 1.0,
        effects: [
            { type: 'shield', value: 3.0, duration: 3, chance: 1.0 },
            { type: 'redirect_damage', value: 0.30, duration: 3, chance: 1.0 },
            { type: 'regen', value: 0.40, duration: 3, chance: 1.0 }
        ],
        element: 'Earth',
        animation: '🛡️✨ {name} becomes the party\'s shield!',
        emoji: '🛡️',
        isActive: true
    },

    // ===== FIGHTER =====
    {
        skillId: 'fighter_raging_inferno',
        name: 'Raging Inferno',
        description: 'Enter berserk mode with increased attack and lifesteal.',
        requiredClass: 'Fighter',
        tier: 2,
        manaCost: 75,
        baseCooldown: 4,
        targetType: 'self',
        damageType: 'physical',
        scalingStat: 'atk',
        scalingMultiplier: 2.5,
        effects: [
            { type: 'attack_buff', value: 0.50, duration: 3, chance: 1.0 },
            { type: 'lifesteal', value: 0.30, duration: 3, chance: 1.0 }
        ],
        element: 'Fire',
        animation: '🔥💪 {name} unleashes unstoppable fury!',
        emoji: '💪',
        isActive: true
    },
    {
        skillId: 'fighter_phoenix_strike',
        name: 'Phoenix Strike',
        description: 'Ultimate attack that grows stronger as HP decreases.',
        requiredClass: 'Fighter',
        tier: 3,
        manaCost: 100,
        baseCooldown: 6,
        targetType: 'single_enemy',
        damageType: 'physical',
        scalingStat: 'atk',
        scalingMultiplier: 7.0,
        conditionalScaling: {
            condition: 'self_missing_hp',
            bonusMultiplier: 7.0
        },
        effects: [
            { type: 'burn', value: 0.50, duration: 3, chance: 1.0 }
        ],
        element: 'Fire',
        animation: '🔥🦅 {name} rises like the phoenix!',
        emoji: '🦅',
        isActive: true
    }
];

async function seedNewSkills() {
    try {
        await connectDB();
        console.log('📦 Connected to MongoDB');
        for (const skillData of NEW_TIER_2_AND_3_SKILLS) {
            await Skill.findOneAndUpdate(
                { skillId: skillData.skillId },
                skillData,
                { upsert: true, new: true }
            );
            console.log(`✅ Seeded: ${skillData.name} (Tier ${skillData.tier})`);
        }
        console.log('✨ Seed Complete!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Seed error:', error);
        process.exit(1);
    }
}

seedNewSkills();
