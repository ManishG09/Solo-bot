const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const Hunter = require('../models/Hunter');
const Monster = require('../models/Monster');
const { connectDB } = require('../config/database');
require('dotenv').config();

const seedDatabase = async () => {
    try {
        await connectDB();
        console.log('📡 Connected to database for seeding...');

        // 1. Seed Hunters
        const huntersData = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/hunters.json'), 'utf8'));
        console.log(`📦 Found ${huntersData.length} hunters to seed.`);

        for (const data of huntersData) {
            await Hunter.findOneAndUpdate(
                { hunterId: data.hunterId },
                data,
                { upsert: true, new: true }
            );
        }
        console.log('✅ Hunters seeded successfully.');

        // 2. Seed Monsters
        const monstersData = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/monsters.json'), 'utf8'));
        console.log(`📦 Found ${monstersData.length} monsters to seed.`);

        for (const data of monstersData) {
            await Monster.findOneAndUpdate(
                { mobId: data.mobId },
                data,
                { upsert: true, new: true }
            );
        }
        console.log('✅ Monsters seeded successfully.');

        console.log('🎉 Seeding complete!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Seeding failed:', error);
        process.exit(1);
    }
};

seedDatabase();
