const mongoose = require('mongoose');

const MonsterSchema = new mongoose.Schema({
    mobId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    type: { type: String, enum: ['Fire', 'Water', 'Nature', 'Dark', 'Light'], required: true },

    // Base Stats (Level 1)
    baseHp: { type: Number, required: true },
    baseAtk: { type: Number, required: true },
    baseDef: { type: Number, required: true },
    baseSpeed: { type: Number, required: true },
    baseSpecialPower: { type: Number, required: true },

    // Rewards (base)
    baseXpReward: { type: Number, required: true },
    baseGoldReward: { type: Number, required: true },

    // Special Ability
    specialAbility: {
        name: { type: String },
        procRate: { type: Number, default: 0.15 },
        damageMultiplier: { type: Number, default: 2.0 }
    },

    // Flavor
    description: { type: String },
    emoji: { type: String },

    // Spawn Rules
    minPlayerLevel: { type: Number, default: 1 },
    maxPlayerLevel: { type: Number, default: null } // null = always
});

module.exports = mongoose.model('Monster', MonsterSchema);
