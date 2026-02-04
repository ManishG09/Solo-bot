const mongoose = require('mongoose');
const Skill = require('../models/Skill');
const fs = require('fs');
const path = require('path');
const { connectDB } = require('../config/database');

// Load actual JSON file
const existingSkills = JSON.parse(
    fs.readFileSync(path.join(__dirname, '../data/signatureSkills.json'), 'utf-8')
);

const TYPE_TO_TARGET_MAPPING = {
    'single_damage': 'single_enemy',
    'multi_hit': 'single_enemy',
    'aoe_damage': 'all_enemies',
    'multi_hit_aoe': 'all_enemies',
    'self_heal': 'self',
    'self_buff': 'self',
    'execute': 'single_enemy'
};

const ELEMENT_TO_DAMAGE_TYPE = {
    'Nature': 'physical',
    'Fire': 'physical',
    'Ice': 'magical',
    'Lightning': 'magical',
    'Dark': 'magical',
    'Light': 'magical',
    'Earth': 'physical',
    'Wind': 'physical',
    'Neutral': 'physical'
};

function parseEffectValue(value) {
    if (typeof value === 'number') return value;
    if (typeof value === 'string') {
        const percentMatch = value.match(/(\d+(?:\.\d+)?)%/);
        if (percentMatch) return parseFloat(percentMatch[1]) / 100;
    }
    return 0.10; // Default
}

function convertOldSkillToNew(oldSkill) {
    const skillId = typeof oldSkill.skillId === 'number'
        ? `skill_${oldSkill.skillId}`
        : oldSkill.skillId;

    const requiredClass = Array.isArray(oldSkill.jobClass)
        ? oldSkill.jobClass[0]
        : (oldSkill.jobClass || 'Fighter');

    // Map base stats from formula
    let scalingStat = (oldSkill.formula?.scaling || 'str').split('_')[0];
    if (scalingStat === 'str') scalingStat = 'atk'; // Prefer derived combat stats for simplified engine

    const scalingMultiplier = oldSkill.formula?.multiplier || oldSkill.formula?.multiplierPerHit || 3.0;

    const targetType = TYPE_TO_TARGET_MAPPING[oldSkill.type] || 'single_enemy';
    const damageType = oldSkill.damageType || ELEMENT_TO_DAMAGE_TYPE[oldSkill.element] || 'physical';

    const effects = (oldSkill.effects || []).map(eff => ({
        type: eff.type,
        value: eff.value || eff.percent || parseEffectValue(eff.damagePercent),
        duration: eff.duration || 0,
        chance: eff.chance || 1.0,
        condition: eff.condition || null
    }));

    // If it's a legacy aoe/multi-hit, we might need to adjust multiplier for the new engine
    let finalMultiplier = scalingMultiplier;
    if (oldSkill.type === 'multi_hit' && oldSkill.hitCount > 1) {
        finalMultiplier = scalingMultiplier * oldSkill.hitCount;
    }

    return {
        skillId: skillId,
        name: oldSkill.name,
        description: oldSkill.description || `${oldSkill.name} - ${oldSkill.element} skill`,
        requiredClass: requiredClass,
        tier: 1,
        manaCost: oldSkill.manaCost || 50,
        baseCooldown: 2,
        targetType: targetType,
        damageType: damageType,
        scalingStat: 'atk', // Unified scaling stat for simplicity in v1.x
        scalingMultiplier: finalMultiplier,
        effects: effects,
        element: oldSkill.element || 'Physical',
        animation: oldSkill.combatLog || `{name} uses ${oldSkill.name}!`,
        emoji: (oldSkill.combatLog && oldSkill.combatLog.match(/([\u2000-\u32ff]|[\ud83c-\ud83e][\udc00-\udfff])/))?.[0] || '⚔️',
        combatLog: oldSkill.combatLog,
        isActive: true
    };
}

async function migrateSkills() {
    try {
        await connectDB();
        console.log('📦 Connected to MongoDB');

        for (const oldSkill of existingSkills) {
            const newSkill = convertOldSkillToNew(oldSkill);
            await Skill.findOneAndUpdate(
                { skillId: newSkill.skillId },
                newSkill,
                { upsert: true, new: true }
            );
            console.log(`✅ Migrated: ${newSkill.name} (${newSkill.skillId})`);
        }

        console.log('✨ Migration Complete!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Migration error:', error);
        process.exit(1);
    }
}

migrateSkills();
