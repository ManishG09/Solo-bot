/**
 * Migration script to add imageUrl to ALL hunters in database
 */

const mongoose = require('mongoose');
const Hunter = require('../models/Hunter');
const Monster = require('../models/Monster');
const { connectDB } = require('../config/database');
require('dotenv').config();

const characterImages = [
    "https://imgur.com/gallery/fuckwoo-Y2RBq8V#/t/sung_jin_woo",
    "https://imgur.com/gallery/fuckwoo-Y2RBq8V#/t/sung_jin_woo",
    "https://imgur.com/gallery/fuckwoo-Y2RBq8V#/t/sung_jin_woo",
    "https://imgur.com/gallery/fuckwoo-Y2RBq8V#/t/sung_jin_woo",
    "https://imgur.com/gallery/fuckwoo-Y2RBq8V#/t/sung_jin_woo",
    "https://imgur.com/gallery/fuckwoo-Y2RBq8V#/t/sung_jin_woo",
    "https://imgur.com/gallery/fuckwoo-Y2RBq8V#/t/sung_jin_woo",
    "https://imgur.com/gallery/fuckwoo-Y2RBq8V#/t/sung_jin_woo",
    "https://imgur.com/gallery/fuckwoo-Y2RBq8V#/t/sung_jin_woo",
    "https://imgur.com/gallery/fuckwoo-Y2RBq8V#/t/sung_jin_woo",
    "https://imgur.com/gallery/fuckwoo-Y2RBq8V#/t/sung_jin_woo",
];

const migrateImages = async () => {
    try {
        await connectDB();
        console.log('📡 Connected to database...');

        // Update all hunters without imageUrl
        const hunters = await Hunter.find();
        console.log(`📦 Found ${hunters.length} hunters`);

        let updated = 0;
        for (const hunter of hunters) {
            if (!hunter.imageUrl) {
                // Assign image based on hunterId rotation
                const imageIndex = (hunter.hunterId - 1) % characterImages.length;
                hunter.imageUrl = characterImages[imageIndex];
                await hunter.save();
                updated++;
                console.log(`✅ Updated hunter ${hunter.hunterId} (${hunter.name}) with imageUrl`);
            }
        }

        console.log(`✅ Updated ${updated} hunters`);

        // Update all monsters without imageUrl
        const monsters = await Monster.find();
        console.log(`📦 Found ${monsters.length} monsters`);

        let updatedMonsters = 0;
        for (const monster of monsters) {
            if (!monster.imageUrl) {
                // Assign image based on mobId rotation
                const imageIndex = (monster.mobId - 1) % characterImages.length;
                monster.imageUrl = characterImages[imageIndex];
                await monster.save();
                updatedMonsters++;
                console.log(`✅ Updated monster ${monster.mobId} (${monster.name}) with imageUrl`);
            }
        }

        console.log(`✅ Updated ${updatedMonsters} monsters`);
        console.log('🎉 Migration complete!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error);
        process.exit(1);
    }
};

migrateImages();
