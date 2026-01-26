const mongoose = require('mongoose');

const MonsterSchema = new mongoose.Schema({
    mobId: { type: Number, required: true, unique: true },
    name: { type: String, required: true },
    type: { type: String, enum: ['Fire', 'Water', 'Nature', 'Dark', 'Light'], required: true },

    // Stats
    baseHp: { type: Number, required: true },
    baseAtk: { type: Number, required: true },
    baseDef: { type: Number, required: true },
    baseSpeed: { type: Number, required: true },
    baseSpecialPower: { type: Number, required: true },

    // Rewards
    baseXpReward: { type: Number, required: true },
    baseGoldReward: { type: Number, required: true },

    // Special Ability (Monsters usually have simpler specials or none)
    specialAbility: {
        name: { type: String },
        procRate: { type: Number, default: 0.10 },
        damageMultiplier: { type: Number, default: 1.5 }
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
