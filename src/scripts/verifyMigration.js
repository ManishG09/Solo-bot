const mongoose = require('mongoose');
const Skill = require('../models/Skill');
const User = require('../models/User');
const dotenv = require('dotenv');

dotenv.config();

async function verify() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('📦 Connected to MongoDB\n');

        // 1. Verify Skills
        console.log('🎯 SKILL DATABASE VERIFICATION\n');
        const totalSkills = await Skill.countDocuments();
        console.log(`Total Skills in DB: ${totalSkills}`);

        const tierBreakdown = await Skill.aggregate([
            { $group: { _id: { class: '$requiredClass', tier: '$tier' }, count: { $sum: 1 } } },
            { $sort: { '_id.class': 1, '_id.tier': 1 } }
        ]);

        console.log('\nSkills by Class & Tier:');
        tierBreakdown.forEach(item => {
            console.log(`  ${item._id.class} Tier ${item._id.tier}: ${item.count} skills`);
        });

        // 2. Verify Hunters
        console.log('\n\n🎴 HUNTER MIGRATION VERIFICATION\n');
        const users = await User.find({ 'hunters.0': { $exists: true } });
        const allHunters = users.flatMap(u => u.hunters);

        const hunterStats = {
            total: allHunters.length,
            withSkills: allHunters.filter(h => h.skills && h.skills.length > 0).length,
            withoutSkills: allHunters.filter(h => !h.skills || h.skills.length === 0).length,
            level10Plus: allHunters.filter(h => h.level >= 10).length,
            level20Plus: allHunters.filter(h => h.level >= 20).length,
            level30: allHunters.filter(h => h.level >= 30).length
        };

        console.log('Hunter Statistics:');
        console.log(`  Total Hunters: ${hunterStats.total}`);
        console.log(`  ✅ With Skills: ${hunterStats.withSkills}`);
        console.log(`  ❌ Without Skills: ${hunterStats.withoutSkills}`);
        console.log(`  Level 10+: ${hunterStats.level10Plus}`);
        console.log(`  Level 20+: ${hunterStats.level20Plus}`);
        console.log(`  Level 30: ${hunterStats.level30}`);

        // 3. Sample Hunters
        process.stdout.write('\n\n📋 SAMPLE HUNTERS:\n');
        for (const hunter of allHunters.slice(0, 3)) {
            console.log(`\n  ${hunter.name} (Lv${hunter.level}, ${hunter.jobClass})`);
            if (hunter.skills && hunter.skills.length > 0) {
                for (const s of hunter.skills) {
                    const sk = await Skill.findOne({ skillId: s.skillId });
                    console.log(`    Slot ${s.slot}: ${sk ? sk.name : s.skillId} (Unlocked at Lv${s.unlockedAt})`);
                }
            } else {
                console.log('    ⚠️ No skills unlocked');
            }
        }

        console.log('\n✨ Verification complete!\n');
        process.exit(0);
    } catch (error) {
        console.error('❌ Verification error:', error);
        process.exit(1);
    }
}

verify();
