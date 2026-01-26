require('dotenv').config();
const mongoose = require('mongoose');
const Hunter = require('../models/Hunter');
const Monster = require('../models/Monster');

const hunters = [
    {
        hunterId: "hunter_forest_wolf",
        name: "Forest Wolf",
        rarity: "Common",
        type: "Nature",
        baseHp: 100,
        baseAtk: 15,
        baseDef: 5,
        baseSpeed: 18,
        baseSpecialPower: 20,
        specialAbility: {
            name: "Pack Tactics",
            description: "Deals 2x damage",
            procRate: 0.20,
            damageMultiplier: 2.0,
            spCost: 15
        },
        emoji: "🐺"
    },
    {
        hunterId: "hunter_rock_golem",
        name: "Rock Golem",
        rarity: "Common",
        type: "Nature",
        baseHp: 120,
        baseAtk: 12,
        baseDef: 8,
        baseSpeed: 10,
        baseSpecialPower: 15,
        specialAbility: {
            name: "Stone Skin",
            description: "Deals 2x damage",
            procRate: 0.20,
            damageMultiplier: 2.0,
            spCost: 10
        },
        emoji: "🗿"
    },
    {
        hunterId: "hunter_ember_sprite",
        name: "Ember Sprite",
        rarity: "Common",
        type: "Fire",
        baseHp: 90,
        baseAtk: 18,
        baseDef: 4,
        baseSpeed: 22,
        baseSpecialPower: 25,
        specialAbility: {
            name: "Flame Burst",
            description: "Deals 2x damage",
            procRate: 0.20,
            damageMultiplier: 2.0,
            spCost: 20
        },
        emoji: "🔥"
    },
    {
        hunterId: "hunter_frost_fox",
        name: "Frost Fox",
        rarity: "Common",
        type: "Water",
        baseHp: 95,
        baseAtk: 16,
        baseDef: 5,
        baseSpeed: 20,
        baseSpecialPower: 22,
        specialAbility: {
            name: "Ice Shard",
            description: "Deals 2x damage",
            procRate: 0.20,
            damageMultiplier: 2.0,
            spCost: 18
        },
        emoji: "❄️"
    },
    {
        hunterId: "hunter_shadow_bat",
        name: "Shadow Bat",
        rarity: "Common",
        type: "Dark",
        baseHp: 85,
        baseAtk: 17,
        baseDef: 4,
        baseSpeed: 25,
        baseSpecialPower: 23,
        specialAbility: {
            name: "Dark Screech",
            description: "Deals 2x damage",
            procRate: 0.20,
            damageMultiplier: 2.0,
            spCost: 17
        },
        emoji: "🦇"
    },
    {
        hunterId: "hunter_thunder_lion",
        name: "Thunder Lion",
        rarity: "Rare",
        type: "Light",
        baseHp: 140,
        baseAtk: 22,
        baseDef: 8,
        baseSpeed: 19,
        baseSpecialPower: 30,
        specialAbility: {
            name: "Lightning Strike",
            description: "Deals 2.5x damage",
            procRate: 0.20,
            damageMultiplier: 2.5,
            spCost: 25
        },
        emoji: "⚡"
    },
    {
        hunterId: "hunter_aqua_serpent",
        name: "Aqua Serpent",
        rarity: "Rare",
        type: "Water",
        baseHp: 130,
        baseAtk: 20,
        baseDef: 10,
        baseSpeed: 16,
        baseSpecialPower: 28,
        specialAbility: {
            name: "Tidal Wave",
            description: "Deals 2.5x damage",
            procRate: 0.20,
            damageMultiplier: 2.5,
            spCost: 23
        },
        emoji: "🐍"
    },
    {
        hunterId: "hunter_magma_titan",
        name: "Magma Titan",
        rarity: "Rare",
        type: "Fire",
        baseHp: 150,
        baseAtk: 24,
        baseDef: 7,
        baseSpeed: 12,
        baseSpecialPower: 27,
        specialAbility: {
            name: "Molten Rage",
            description: "Deals 2.5x damage",
            procRate: 0.20,
            damageMultiplier: 2.5,
            spCost: 22
        },
        emoji: "🌋"
    },
    {
        hunterId: "hunter_celestial_phoenix",
        name: "Celestial Phoenix",
        rarity: "Epic",
        type: "Light",
        baseHp: 180,
        baseAtk: 30,
        baseDef: 12,
        baseSpeed: 23,
        baseSpecialPower: 35,
        specialAbility: {
            name: "Divine Flames",
            description: "Deals 3x damage",
            procRate: 0.20,
            damageMultiplier: 3.0,
            spCost: 30
        },
        emoji: "🦅"
    },
    {
        hunterId: "hunter_void_dragon",
        name: "Void Dragon",
        rarity: "Epic",
        type: "Dark",
        baseHp: 200,
        baseAtk: 28,
        baseDef: 15,
        baseSpeed: 15,
        baseSpecialPower: 35,
        specialAbility: {
            name: "Void Claw",
            description: "Deals 3x damage",
            procRate: 0.20,
            damageMultiplier: 3.0,
            spCost: 28
        },
        emoji: "🐉"
    }
];

const monsters = [
    {
        mobId: "mob_goblin",
        name: "Goblin",
        type: "Nature",
        baseHp: 80,
        baseAtk: 12,
        baseDef: 3,
        baseSpeed: 15,
        baseSpecialPower: 18,
        baseXpReward: 25,
        baseGoldReward: 15,
        specialAbility: {
            name: "Savage Strike",
            procRate: 0.15,
            damageMultiplier: 2.0
        },
        emoji: "👹",
        minPlayerLevel: 1,
        maxPlayerLevel: 5
    },
    {
        mobId: "mob_slime",
        name: "Slime",
        type: "Water",
        baseHp: 70,
        baseAtk: 10,
        baseDef: 5,
        baseSpeed: 12,
        baseSpecialPower: 15,
        baseXpReward: 20,
        baseGoldReward: 12,
        specialAbility: {
            name: "Sticky Splash",
            procRate: 0.15,
            damageMultiplier: 2.0
        },
        emoji: "💧",
        minPlayerLevel: 1,
        maxPlayerLevel: 5
    },
    {
        mobId: "mob_imp",
        name: "Imp",
        type: "Dark",
        baseHp: 90,
        baseAtk: 15,
        baseDef: 4,
        baseSpeed: 18,
        baseSpecialPower: 20,
        baseXpReward: 30,
        baseGoldReward: 20,
        specialAbility: {
            name: "Shadow Bolt",
            procRate: 0.15,
            damageMultiplier: 2.0
        },
        emoji: "😈",
        minPlayerLevel: 3,
        maxPlayerLevel: 8
    },
    {
        mobId: "mob_flame_sprite",
        name: "Flame Sprite",
        type: "Fire",
        baseHp: 85,
        baseAtk: 16,
        baseDef: 3,
        baseSpeed: 20,
        baseSpecialPower: 22,
        baseXpReward: 28,
        baseGoldReward: 18,
        specialAbility: {
            name: "Fire Blast",
            procRate: 0.15,
            damageMultiplier: 2.0
        },
        emoji: "🔥",
        minPlayerLevel: 3,
        maxPlayerLevel: 8
    },
    {
        mobId: "mob_stone_elemental",
        name: "Stone Elemental",
        type: "Nature",
        baseHp: 120,
        baseAtk: 18,
        baseDef: 8,
        baseSpeed: 10,
        baseSpecialPower: 18,
        baseXpReward: 40,
        baseGoldReward: 30,
        specialAbility: {
            name: "Boulder Crush",
            procRate: 0.15,
            damageMultiplier: 2.5
        },
        emoji: "⛰️",
        minPlayerLevel: 5,
        maxPlayerLevel: 12
    },
    {
        mobId: "mob_ice_wraith",
        name: "Ice Wraith",
        type: "Water",
        baseHp: 110,
        baseAtk: 20,
        baseDef: 6,
        baseSpeed: 16,
        baseSpecialPower: 25,
        baseXpReward: 50,
        baseGoldReward: 40,
        specialAbility: {
            name: "Frost Nova",
            procRate: 0.15,
            damageMultiplier: 2.5
        },
        emoji: "🧊",
        minPlayerLevel: 8,
        maxPlayerLevel: 15
    },
    {
        mobId: "mob_shadow_demon",
        name: "Shadow Demon",
        type: "Dark",
        baseHp: 140,
        baseAtk: 25,
        baseDef: 7,
        baseSpeed: 19,
        baseSpecialPower: 28,
        baseXpReward: 65,
        baseGoldReward: 55,
        specialAbility: {
            name: "Dark Pulse",
            procRate: 0.15,
            damageMultiplier: 2.5
        },
        emoji: "👿",
        minPlayerLevel: 10,
        maxPlayerLevel: 18
    },
    {
        mobId: "mob_ancient_drake",
        name: "Ancient Drake",
        type: "Fire",
        baseHp: 180,
        baseAtk: 30,
        baseDef: 10,
        baseSpeed: 14,
        baseSpecialPower: 30,
        baseXpReward: 80,
        baseGoldReward: 70,
        specialAbility: {
            name: "Dragon Breath",
            procRate: 0.15,
            damageMultiplier: 3.0
        },
        emoji: "🐲",
        minPlayerLevel: 15,
        maxPlayerLevel: 20
    }
];

async function seedDatabase() {
    try {
        const mongoUri = process.env.MONGODB_URI;
        if (!mongoUri || mongoUri.includes('your_')) {
            console.warn('⚠️  Skipping seed: MONGODB_URI is not set or is still a placeholder.');
            process.exit(0);
        }

        await mongoose.connect(mongoUri);
        console.log('Connected to MongoDB for seeding...');

        // Clear existing data
        await Hunter.deleteMany({});
        console.log('Cleared Hunter collection.');
        await Monster.deleteMany({});
        console.log('Cleared Monster collection.');

        // Insert new data
        await Hunter.insertMany(hunters);
        console.log(`Successfully seeded ${hunters.length} hunters.`);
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
