const mongoose = require('mongoose');

const HunterSchema = new mongoose.Schema({
    hunterId: { type: Number, required: true, unique: true },
    name: { type: String, required: true },
    rarity: { type: String, enum: ['C', 'R', 'SR', 'SSR', 'UR', 'MYTHIC'], required: true },
    stars: { type: Number, enum: [1, 2, 3, 4, 5, 6], default: 1 },
    type: { type: String, enum: ['Fire', 'Water', 'Nature', 'Dark', 'Light', 'Wind'], required: true },
    jobClass: { type: String, enum: ['Mage', 'Assassin', 'Tank', 'Fighter'], default: 'Fighter' },
    imageUrl: { type: String }, // Character portrait image URL

    // --- Core Attributes (New) ---
    str: { type: Number, default: 10 },
    vit: { type: Number, default: 10 },
    agi: { type: Number, default: 10 },
    int: { type: Number, default: 10 },
    per: { type: Number, default: 10 },

    // --- NEW Skill System Slots (Lv10, 20, 30) ---
    skills: [{
        slot: { type: Number, min: 1, max: 3 },
        skillId: { type: String },
        tier: { type: Number }
    }],

    // --- Derived Combat Stats (Cached/Display) ---
    baseHp: { type: Number, required: true },
    baseAtk: { type: Number, required: true },
    baseDef: { type: Number, required: true },
    baseSpeed: { type: Number, required: true },
    baseSpecialPower: { type: Number, required: true },

    // Special Ability (Advanced)
    specialAbility: {
        name: { type: String, required: true },
        description: { type: String, required: true },
        type: { type: String, default: 'single_damage' }, // 'single_damage', 'aoe_damage', 'self_heal', 'self_buff', 'execute'
        value: { type: Number, required: true }, // Multiplier (150 = 150%)
        target: { type: String, default: 'single_enemy' }, // 'single_enemy', 'all_enemies', 'self'
        duration: { type: Number, default: 0 }, // For buffs/debuffs
        spCost: { type: Number, default: 100 } // Always 100 for now
    },

    // Passive Ability (Always Active)
    passive: {
        name: { type: String, default: 'Determination' },
        description: { type: String, default: 'Increases Attack by 5%.' },
        effect: { type: String, default: 'atk_boost_5' }, // 'atk_boost_10', 'hp_boost_20', etc.
        value: { type: Number, default: 5 }
    },

    // Leadership Buff (for squad system)
    leadershipBuff: {
        description: { type: String },
        targetType: { type: String }, // 'Dark', 'Beast', 'Sword'
        stat: { type: String }, // 'atk', 'critRate', 'hp'
        value: { type: Number } // 0.20 = +20%
    }
});

// Index for performance when querying by rarity
HunterSchema.index({ rarity: 1 });

HunterSchema.statics.getNextId = async function () {
    const lastHunter = await this.findOne().sort({ hunterId: -1 });
    return lastHunter ? lastHunter.hunterId + 1 : 1;
};

module.exports = mongoose.model('Hunter', HunterSchema);
