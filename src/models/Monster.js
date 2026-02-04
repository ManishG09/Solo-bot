const mongoose = require('mongoose');

const MonsterSchema = new mongoose.Schema({
    mobId: { type: Number, required: true, unique: true },
    name: { type: String, required: true },
    type: { type: String, enum: ['Fire', 'Water', 'Nature', 'Dark', 'Light', 'Beast', 'Humanoid', 'Undead', 'Demon', 'Magic'], required: true },
    imageUrl: { type: String }, // Monster/Character portrait image URL

    // --- Core Attributes (New) ---
    str: { type: Number, default: 10 },
    vit: { type: Number, default: 10 },
    agi: { type: Number, default: 10 },
    int: { type: Number, default: 10 },
    per: { type: Number, default: 10 },

    // --- Derived Combat Stats (Cached/Display) ---
    baseHp: { type: Number, default: 0 },
    baseAtk: { type: Number, default: 0 },
    baseDef: { type: Number, default: 0 },
    baseSpeed: { type: Number, default: 0 },
    baseSpecialPower: { type: Number, default: 0 },

    // Rewards
    baseXpReward: { type: Number, default: 0 },
    baseGoldReward: { type: Number, default: 0 },

    // Advanced Combat Stats
    manaMax: { type: Number, default: 100 },

    // Special Ability
    specialAbility: {
        name: { type: String, default: 'Heavy Strike' },
        description: { type: String, default: 'Deals heavy damage.' },
        type: { type: String, default: 'single_damage' },
        value: { type: Number, default: 150 }, // 150% damage
        target: { type: String, default: 'single_enemy' },
        duration: { type: Number, default: 0 }
    },

    // Passive Ability
    passive: {
        name: { type: String, default: 'Wild Instinct' },
        description: { type: String, default: 'Slightly increases defense.' },
        effect: { type: String, default: 'def_boost_5' },
        value: { type: Number, default: 5 }
    },

    // Meta
    emoji: { type: String },
    minPlayerLevel: { type: Number, default: 1 },
    maxPlayerLevel: { type: Number, default: null } // null = always
});

// Compound index for efficient monster selection by player level
MonsterSchema.index({ minPlayerLevel: 1, maxPlayerLevel: 1 });

MonsterSchema.statics.getNextId = async function () {
    const lastMonster = await this.findOne().sort({ mobId: -1 });
    return lastMonster ? lastMonster.mobId + 1 : 1;
};

module.exports = mongoose.model('Monster', MonsterSchema);
