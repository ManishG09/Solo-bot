const { connectDB } = require('../config/database');
const config = require('../config');
const Monster = require('../models/Monster');

// 20 Monsters covering levels 1-20
const monsters = [
    // E-Rank Easy (Level 1-3) - Very easy for new players
    {
        mobId: 101,
        name: "Tiny Rat",
        type: "Nature",
        baseHp: 50,
        baseAtk: 8,
        baseDef: 2,
        baseSpeed: 12,
        baseSpecialPower: 10,
        baseXpReward: 15,
        baseGoldReward: 10,
        specialAbility: { name: "Nibble", procRate: 0.10, damageMultiplier: 1.5 },
        emoji: "🐀",
        minPlayerLevel: 1,
        maxPlayerLevel: 3
    },
    {
        mobId: 102,
        name: "Weak Skeleton",
        type: "Dark",
        baseHp: 55,
        baseAtk: 9,
        baseDef: 2,
        baseSpeed: 10,
        baseSpecialPower: 12,
        baseXpReward: 18,
        baseGoldReward: 12,
        specialAbility: { name: "Bone Rattle", procRate: 0.10, damageMultiplier: 1.5 },
        emoji: "💀",
        minPlayerLevel: 1,
        maxPlayerLevel: 3
    },
    {
        mobId: 103,
        name: "Baby Spider",
        type: "Nature",
        baseHp: 45,
        baseAtk: 10,
        baseDef: 1,
        baseSpeed: 14,
        baseSpecialPower: 10,
        baseXpReward: 15,
        baseGoldReward: 10,
        specialAbility: { name: "Web Spit", procRate: 0.10, damageMultiplier: 1.5 },
        emoji: "🕷️",
        minPlayerLevel: 1,
        maxPlayerLevel: 3
    },
    {
        mobId: 104,
        name: "Cave Bat",
        type: "Dark",
        baseHp: 48,
        baseAtk: 9,
        baseDef: 2,
        baseSpeed: 16,
        baseSpecialPower: 11,
        baseXpReward: 16,
        baseGoldReward: 11,
        specialAbility: { name: "Screech", procRate: 0.10, damageMultiplier: 1.5 },
        emoji: "🦇",
        minPlayerLevel: 1,
        maxPlayerLevel: 3
    },

    // E-Rank Normal (Level 1-5)
    {
        mobId: 1,
        name: "Goblin",
        type: "Nature",
        baseHp: 80,
        baseAtk: 12,
        baseDef: 3,
        baseSpeed: 15,
        baseSpecialPower: 18,
        baseXpReward: 25,
        baseGoldReward: 15,
        specialAbility: { name: "Savage Strike", procRate: 0.15, damageMultiplier: 2.0 },
        emoji: "👹",
        minPlayerLevel: 1,
        maxPlayerLevel: 5
    },
    {
        mobId: 2,
        name: "Slime",
        type: "Water",
        baseHp: 70,
        baseAtk: 10,
        baseDef: 5,
        baseSpeed: 12,
        baseSpecialPower: 15,
        baseXpReward: 20,
        baseGoldReward: 12,
        specialAbility: { name: "Sticky Splash", procRate: 0.15, damageMultiplier: 2.0 },
        emoji: "💧",
        minPlayerLevel: 1,
        maxPlayerLevel: 5
    },
    {
        mobId: 105,
        name: "Wild Boar",
        type: "Nature",
        baseHp: 75,
        baseAtk: 11,
        baseDef: 4,
        baseSpeed: 13,
        baseSpecialPower: 14,
        baseXpReward: 22,
        baseGoldReward: 14,
        specialAbility: { name: "Charge", procRate: 0.15, damageMultiplier: 1.8 },
        emoji: "🐗",
        minPlayerLevel: 2,
        maxPlayerLevel: 5
    },

    // D-Rank (Level 3-8)
    {
        mobId: 3,
        name: "Imp",
        type: "Dark",
        baseHp: 90,
        baseAtk: 15,
        baseDef: 4,
        baseSpeed: 18,
        baseSpecialPower: 20,
        baseXpReward: 30,
        baseGoldReward: 20,
        specialAbility: { name: "Shadow Bolt", procRate: 0.15, damageMultiplier: 2.0 },
        emoji: "😈",
        minPlayerLevel: 3,
        maxPlayerLevel: 8
    },
    {
        mobId: 4,
        name: "Flame Sprite",
        type: "Fire",
        baseHp: 85,
        baseAtk: 16,
        baseDef: 3,
        baseSpeed: 20,
        baseSpecialPower: 22,
        baseXpReward: 28,
        baseGoldReward: 18,
        specialAbility: { name: "Fire Blast", procRate: 0.15, damageMultiplier: 2.0 },
        emoji: "🔥",
        minPlayerLevel: 3,
        maxPlayerLevel: 8
    },
    {
        mobId: 106,
        name: "Orc Scout",
        type: "Nature",
        baseHp: 95,
        baseAtk: 14,
        baseDef: 5,
        baseSpeed: 15,
        baseSpecialPower: 18,
        baseXpReward: 32,
        baseGoldReward: 22,
        specialAbility: { name: "Brutal Swing", procRate: 0.15, damageMultiplier: 2.0 },
        emoji: "👺",
        minPlayerLevel: 4,
        maxPlayerLevel: 8
    },
    {
        mobId: 107,
        name: "Poison Toad",
        type: "Water",
        baseHp: 88,
        baseAtk: 13,
        baseDef: 6,
        baseSpeed: 11,
        baseSpecialPower: 20,
        baseXpReward: 30,
        baseGoldReward: 20,
        specialAbility: { name: "Toxic Spit", procRate: 0.18, damageMultiplier: 1.8 },
        emoji: "🐸",
        minPlayerLevel: 4,
        maxPlayerLevel: 8
    },

    // C-Rank (Level 5-12)
    {
        mobId: 5,
        name: "Stone Elemental",
        type: "Nature",
        baseHp: 120,
        baseAtk: 18,
        baseDef: 8,
        baseSpeed: 10,
        baseSpecialPower: 18,
        baseXpReward: 40,
        baseGoldReward: 30,
        specialAbility: { name: "Boulder Crush", procRate: 0.15, damageMultiplier: 2.5 },
        emoji: "⛰️",
        minPlayerLevel: 5,
        maxPlayerLevel: 12
    },
    {
        mobId: 108,
        name: "Forest Troll",
        type: "Nature",
        baseHp: 130,
        baseAtk: 20,
        baseDef: 7,
        baseSpeed: 9,
        baseSpecialPower: 16,
        baseXpReward: 45,
        baseGoldReward: 35,
        specialAbility: { name: "Regenerate", procRate: 0.15, damageMultiplier: 2.2 },
        emoji: "🧟",
        minPlayerLevel: 6,
        maxPlayerLevel: 12
    },
    {
        mobId: 109,
        name: "Lightning Wolf",
        type: "Light",
        baseHp: 100,
        baseAtk: 22,
        baseDef: 5,
        baseSpeed: 24,
        baseSpecialPower: 25,
        baseXpReward: 48,
        baseGoldReward: 38,
        specialAbility: { name: "Thunder Fang", procRate: 0.15, damageMultiplier: 2.3 },
        emoji: "⚡",
        minPlayerLevel: 6,
        maxPlayerLevel: 12
    },

    // B-Rank (Level 8-15)
    {
        mobId: 6,
        name: "Ice Wraith",
        type: "Water",
        baseHp: 110,
        baseAtk: 20,
        baseDef: 6,
        baseSpeed: 16,
        baseSpecialPower: 25,
        baseXpReward: 50,
        baseGoldReward: 40,
        specialAbility: { name: "Frost Nova", procRate: 0.15, damageMultiplier: 2.5 },
        emoji: "🧊",
        minPlayerLevel: 8,
        maxPlayerLevel: 15
    },
    {
        mobId: 110,
        name: "Dark Knight",
        type: "Dark",
        baseHp: 135,
        baseAtk: 23,
        baseDef: 10,
        baseSpeed: 14,
        baseSpecialPower: 22,
        baseXpReward: 55,
        baseGoldReward: 45,
        specialAbility: { name: "Shadow Slash", procRate: 0.15, damageMultiplier: 2.4 },
        emoji: "🗡️",
        minPlayerLevel: 8,
        maxPlayerLevel: 15
    },
    {
        mobId: 111,
        name: "Phoenix Hatchling",
        type: "Fire",
        baseHp: 115,
        baseAtk: 24,
        baseDef: 5,
        baseSpeed: 22,
        baseSpecialPower: 28,
        baseXpReward: 58,
        baseGoldReward: 48,
        specialAbility: { name: "Flame Rebirth", procRate: 0.15, damageMultiplier: 2.5 },
        emoji: "🐦",
        minPlayerLevel: 9,
        maxPlayerLevel: 15
    },

    // A-Rank (Level 10-18)
    {
        mobId: 7,
        name: "Shadow Demon",
        type: "Dark",
        baseHp: 140,
        baseAtk: 25,
        baseDef: 7,
        baseSpeed: 19,
        baseSpecialPower: 28,
        baseXpReward: 65,
        baseGoldReward: 55,
        specialAbility: { name: "Dark Pulse", procRate: 0.15, damageMultiplier: 2.5 },
        emoji: "👿",
        minPlayerLevel: 10,
        maxPlayerLevel: 18
    },
    {
        mobId: 112,
        name: "Elder Lich",
        type: "Dark",
        baseHp: 125,
        baseAtk: 28,
        baseDef: 6,
        baseSpeed: 16,
        baseSpecialPower: 35,
        baseXpReward: 70,
        baseGoldReward: 60,
        specialAbility: { name: "Death Ray", procRate: 0.15, damageMultiplier: 2.8 },
        emoji: "☠️",
        minPlayerLevel: 12,
        maxPlayerLevel: 18
    },

    // S-Rank (Level 15-20) - Boss Monsters
    {
        mobId: 8,
        name: "Ancient Drake",
        type: "Fire",
        baseHp: 180,
        baseAtk: 30,
        baseDef: 10,
        baseSpeed: 14,
        baseSpecialPower: 30,
        baseXpReward: 80,
        baseGoldReward: 70,
        specialAbility: { name: "Dragon Breath", procRate: 0.15, damageMultiplier: 3.0 },
        emoji: "🐲",
        minPlayerLevel: 15,
        maxPlayerLevel: 20
    }
];

async function seedDatabase() {
    try {
        if (!config.mongoUri || config.mongoUri.includes('your_')) {
            console.warn('⚠️ Skipping seed: MONGODB_URI is not set or is still a placeholder.');
            process.exit(0);
        }

        await connectDB();
        console.log('Connected to MongoDB for seeding...');

        // Clear existing monsters
        await Monster.deleteMany({});
        console.log('Cleared Monster collection.');

        // Insert new data
        await Monster.insertMany(monsters);
        console.log(`Successfully seeded ${monsters.length} monsters.`);

        console.log('✅ Database Seeded Successfully!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error seeding database:', error);
        process.exit(1);
    }
}

seedDatabase();
