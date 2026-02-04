/**
 * Migration Script: Add Signature Skills to Existing Hunters
 * Run this once to update old hunter data
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const skillService = require('../services/skillService');

async function migrateSignatureSkills() {
    try {
        console.log('🔄 Connecting to database...');
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected to database');

        // Load skills
        skillService.loadSkills();

        console.log('🔄 Finding all users...');
        const users = await User.find({});
        console.log(`Found ${users.length} users`);

        let updatedCount = 0;
        let assignedCount = 0;

        for (const user of users) {
            let userModified = false;

            for (const hunter of user.hunters) {
                // Check if hunter already has signatureSkill field
                if (!hunter.signatureSkill) {
                    hunter.signatureSkill = {
                        skillId: null,
                        name: null,
                        unlockedAt: null
                    };
                    userModified = true;
                    console.log(`  Added signatureSkill field to ${hunter.name}`);
                }

                // Auto-assign skill to Level 10+ hunters
                if ((hunter.level || 1) >= 10 && !hunter.signatureSkill.skillId) {
                    const skill = skillService.assignSkillToHunter(hunter);
                    if (skill) {
                        assignedCount++;
                        userModified = true;
                        console.log(`  ✨ Assigned ${skill.name} to ${hunter.name} (Level ${hunter.level})`);
                    }
                }
            }

            if (userModified) {
                await user.save();
                updatedCount++;
            }
        }

        console.log('\\n✅ Migration complete!');
        console.log(`📊 Updated ${updatedCount} users`);
        console.log(`✨ Assigned ${assignedCount} signature skills to Level 10+ hunters`);

        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error);
        process.exit(1);
    }
}

migrateSignatureSkills();
