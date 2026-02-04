/**
 * Populate Hunters Script
 * Phase 1: Seeds the database with legendary hunters from Solo Leveling universe
 * Run with: node scripts/populateHunters.js
 */

require('dotenv').config();
const dns = require('dns');
// Force Google DNS for SRV resolution (fixes connection issues)
dns.setServers(['8.8.8.8', '8.8.4.4']);

const mongoose = require('mongoose');
const Hunter = require('../models/Hunter');

const LEGENDARY_HUNTERS = [
    // SSR (5★) - Legendary
    {
        hunterId: 1001,
        name: 'Cha Hae-In',
        rarity: 'SSR',
        stars: 5,
        type: 'Light',
        baseHp: 150,
        baseAtk: 35,
        baseDef: 12,
        baseSpeed: 25,
        baseSpecialPower: 30,
        specialAbility: {
            name: 'Sword Dance',
            description: 'A flurry of precise sword strikes dealing massive damage.',
            procRate: 0.25,
            damageMultiplier: 2.5,
            spCost: 40
        },
        description: 'S-Rank Hunter and Vice Guild Master of the Hunters Guild.',
        emoji: '⚔️',
        manaMax: 120,
        manaRegen: 25,
        traits: [
            { type: 'STAT_MOD', stat: 'critRate', value: 0.15, condition: 'always' }
        ],
        leadershipBuff: {
            description: '+15% Crit Rate to Sword-wielding monsters',
            targetType: 'Sword',
            stat: 'critRate',
            value: 0.15
        }
    },
    {
        hunterId: 1002,
        name: 'Choi Jong-In',
        rarity: 'SSR',
        stars: 5,
        type: 'Fire',
        baseHp: 120,
        baseAtk: 42,
        baseDef: 8,
        baseSpeed: 20,
        baseSpecialPower: 35,
        specialAbility: {
            name: 'Flame Spear',
            description: 'Summons devastating pillars of fire.',
            procRate: 0.20,
            damageMultiplier: 3.0,
            spCost: 50
        },
        description: 'S-Rank Mage and Guild Master of the Hunters Guild.',
        emoji: '🔥',
        manaMax: 150,
        manaRegen: 30,
        traits: [
            { type: 'STAT_MOD', stat: 'atk', value: 0.20, condition: 'enemy_fire_weak' }
        ],
        leadershipBuff: {
            description: '+20% ATK to Fire-type monsters',
            targetType: 'Fire',
            stat: 'atk',
            value: 0.20
        }
    },
    {
        hunterId: 1003,
        name: 'Baek Yoonho',
        rarity: 'SSR',
        stars: 5,
        type: 'Light',
        baseHp: 200,
        baseAtk: 28,
        baseDef: 18,
        baseSpeed: 22,
        baseSpecialPower: 25,
        specialAbility: {
            name: 'Beast Transformation',
            description: 'Transform into a white tiger, greatly boosting all stats.',
            procRate: 0.15,
            damageMultiplier: 2.0,
            spCost: 45
        },
        description: 'S-Rank Hunter and Guild Master of the White Tiger Guild.',
        emoji: '🐯',
        manaMax: 100,
        manaRegen: 20,
        traits: [
            { type: 'STAT_MOD', stat: 'def', value: 0.50, condition: 'hp_lt_30' }
        ],
        leadershipBuff: {
            description: '+25% HP to Beast-type monsters',
            targetType: 'Beast',
            stat: 'hp',
            value: 0.25
        }
    },

    // Epic (4★) - Elite
    {
        hunterId: 2001,
        name: 'Seo Ji-Woo',
        rarity: 'Epic',
        stars: 4,
        type: 'Water',
        baseHp: 180,
        baseAtk: 22,
        baseDef: 20,
        baseSpeed: 15,
        baseSpecialPower: 25,
        specialAbility: {
            name: 'Water Dragon Strike',
            description: 'A powerful water-based shield and attack combo.',
            procRate: 0.20,
            damageMultiplier: 1.8,
            spCost: 35
        },
        description: 'A-Rank Tank specialized in water magic.',
        emoji: '💧',
        manaMax: 100,
        manaRegen: 20,
        traits: [
            { type: 'STAT_MOD', stat: 'def', value: 0.10, condition: 'always' }
        ],
        leadershipBuff: {
            description: '+15% DEF to Water-type monsters',
            targetType: 'Water',
            stat: 'def',
            value: 0.15
        }
    },
    {
        hunterId: 2002,
        name: 'Emma Laurent',
        rarity: 'Epic',
        stars: 4,
        type: 'Fire',
        baseHp: 160,
        baseAtk: 25,
        baseDef: 18,
        baseSpeed: 16,
        baseSpecialPower: 22,
        specialAbility: {
            name: 'Flame Strike',
            description: 'A defensive fire attack that scales with defense.',
            procRate: 0.22,
            damageMultiplier: 1.6,
            spCost: 30
        },
        description: 'A-Rank Tank with fire affinity.',
        emoji: '🛡️',
        manaMax: 100,
        manaRegen: 20,
        traits: [
            { type: 'DAMAGE_REFLECT', stat: 'fire', value: 0.05, condition: 'always' }
        ],
        leadershipBuff: null
    },
    {
        hunterId: 2003,
        name: 'Alicia Blanche',
        rarity: 'Epic',
        stars: 4,
        type: 'Water',
        baseHp: 110,
        baseAtk: 38,
        baseDef: 8,
        baseSpeed: 18,
        baseSpecialPower: 30,
        specialAbility: {
            name: 'Winter Embrace',
            description: 'Freezes enemies in place, dealing ice damage.',
            procRate: 0.18,
            damageMultiplier: 2.2,
            spCost: 40
        },
        description: 'A-Rank Mage specializing in ice magic.',
        emoji: '❄️',
        manaMax: 130,
        manaRegen: 25,
        traits: [
            { type: 'CC_BONUS', stat: 'freeze', value: 0.10, condition: 'always' }
        ],
        leadershipBuff: null
    },
    {
        hunterId: 2004,
        name: 'Min Byung-Gu',
        rarity: 'Epic',
        stars: 4,
        type: 'Light',
        baseHp: 140,
        baseAtk: 15,
        baseDef: 12,
        baseSpeed: 20,
        baseSpecialPower: 35,
        specialAbility: {
            name: 'Divine Blessing',
            description: 'Heals allies and provides a defensive buff.',
            procRate: 0.25,
            damageMultiplier: 0, // Healer
            spCost: 35
        },
        description: 'S-Rank Healer, one of the best in Korea.',
        emoji: '✨',
        manaMax: 150,
        manaRegen: 30,
        traits: [
            { type: 'HEAL_BONUS', stat: 'healing', value: 0.20, condition: 'always' }
        ],
        leadershipBuff: {
            description: '+10% HP Regen to all allies',
            targetType: 'All',
            stat: 'hpRegen',
            value: 0.10
        }
    },

    // Rare (3★)
    {
        hunterId: 3001,
        name: 'Kang Taeshik',
        rarity: 'Rare',
        stars: 3,
        type: 'Dark',
        baseHp: 100,
        baseAtk: 30,
        baseDef: 6,
        baseSpeed: 28,
        baseSpecialPower: 20,
        specialAbility: {
            name: 'Bloodlust',
            description: 'Speed-based damage that increases with kills.',
            procRate: 0.30,
            damageMultiplier: 1.5,
            spCost: 25
        },
        description: 'B-Rank Assassin with a dark past.',
        emoji: '🗡️',
        manaMax: 80,
        manaRegen: 20,
        traits: [
            { type: 'STAT_MOD', stat: 'atk', value: 0.10, condition: 'on_kill' }
        ],
        leadershipBuff: null
    },
    {
        hunterId: 3002,
        name: 'Woo Jinchul',
        rarity: 'Rare',
        stars: 3,
        type: 'Wind',
        baseHp: 130,
        baseAtk: 22,
        baseDef: 14,
        baseSpeed: 20,
        baseSpecialPower: 22,
        specialAbility: {
            name: 'Iron Fist',
            description: 'A powerful punch that can stun enemies.',
            procRate: 0.20,
            damageMultiplier: 1.4,
            spCost: 25
        },
        description: 'A-Rank Fighter and Chief of the Surveillance Team.',
        emoji: '👊',
        manaMax: 100,
        manaRegen: 20,
        traits: [
            { type: 'CC_BONUS', stat: 'stun', value: 0.08, condition: 'always' }
        ],
        leadershipBuff: null
    },
    {
        hunterId: 3003,
        name: 'Hwang Dongsoo',
        rarity: 'Rare',
        stars: 3,
        type: 'Wind',
        baseHp: 140,
        baseAtk: 28,
        baseDef: 10,
        baseSpeed: 18,
        baseSpecialPower: 20,
        specialAbility: {
            name: 'Ravage',
            description: 'Unleashes raw destructive power.',
            procRate: 0.22,
            damageMultiplier: 1.8,
            spCost: 30
        },
        description: 'S-Rank Fighter from the Scavenger Guild.',
        emoji: '💪',
        manaMax: 90,
        manaRegen: 18,
        traits: [
            { type: 'STAT_MOD', stat: 'atk', value: 0.15, condition: 'hp_gt_80' }
        ],
        leadershipBuff: null
    }
];

async function populateHunters() {
    try {
        console.log('🔗 Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected to MongoDB');

        console.log('🗑️ Clearing existing hunters...');
        await Hunter.deleteMany({});

        console.log('📥 Inserting legendary hunters...');
        const result = await Hunter.insertMany(LEGENDARY_HUNTERS);
        console.log(`✅ Successfully inserted ${result.length} hunters!`);

        // Display summary
        const ssrCount = result.filter(h => h.rarity === 'SSR').length;
        const epicCount = result.filter(h => h.rarity === 'Epic').length;
        const rareCount = result.filter(h => h.rarity === 'Rare').length;

        console.log('\n📊 Hunter Roster Summary:');
        console.log(`   SSR (5★): ${ssrCount} hunters`);
        console.log(`   Epic (4★): ${epicCount} hunters`);
        console.log(`   Rare (3★): ${rareCount} hunters`);

        result.forEach(h => {
            console.log(`   ${h.emoji} ${h.name} [${h.rarity}] - ${h.type}`);
        });

        await mongoose.connection.close();
        console.log('\n✅ Database seeded successfully!');
    } catch (error) {
        console.error('❌ Error populating hunters:', error);
        process.exit(1);
    }
}

populateHunters();
