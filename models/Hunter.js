const mongoose = require('mongoose');

const HunterSchema = new mongoose.Schema({
    hunterId: { type: Number, required: true, unique: true },
    name: { type: String, required: true },
    rarity: { type: String, enum: ['Common', 'Rare', 'Epic'], required: true },
    type: { type: String, enum: ['Fire', 'Water', 'Nature', 'Dark', 'Light'], required: true },

    // Base Stats (Level 1)
    baseHp: { type: Number, required: true },
    baseAtk: { type: Number, required: true },
    baseDef: { type: Number, required: true },
    baseSpeed: { type: Number, required: true },
    baseSpecialPower: { type: Number, required: true },

    // Special Ability
    specialAbility: {
        name: { type: String, required: true },
        description: { type: String, required: true },
        procRate: { type: Number, default: 0.20 },
        damageMultiplier: { type: Number, required: true },
        spCost: { type: Number, required: true }
    },

    // Flavor
    description: { type: String },
    emoji: { type: String }
});

// Index for performance when querying by rarity
HunterSchema.index({ rarity: 1 });

HunterSchema.statics.getNextId = async function () {
    const lastHunter = await this.findOne().sort({ hunterId: -1 });
    return lastHunter ? lastHunter.hunterId + 1 : 1;
};

module.exports = mongoose.model('Hunter', HunterSchema);
