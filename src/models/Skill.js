const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const EffectSchema = new Schema({
    type: {
        type: String,
        enum: [
            // DoT (Damage over Time)
            'poison', 'burn', 'bleed',
            // Control
            'freeze', 'stun', 'slow', 'silence',
            // Healing
            'heal', 'regen', 'revive',
            // Protection
            'shield', 'damage_reduction', 'invulnerability',
            // Buffs
            'attack_buff', 'defense_buff', 'speed_buff', 'evasion_buff',
            // Debuffs
            'attack_debuff', 'defense_debuff', 'weaken', 'armor_break', 'defense_break',
            // Utility
            'cleanse', 'dispel', 'taunt', 'counter', 'lifesteal', 'redirect_damage',
            'guaranteed_crit', 'ignore_defense', 'extra_vs_dark'
        ],
        required: true
    },
    // For DoT/Healing: multiplier of caster's stat (e.g., 0.20 = 20% ATK per turn)
    // For Buffs: percentage increase (e.g., 0.30 = +30% ATK)
    // For Shield: multiplier of caster's stat (e.g., 2.5 = 250% INT shield)
    // For percentage strings like "20%", converted to 0.20
    value: { type: Number },
    percent: { type: Number }, // Some skills use 'percent' instead of 'value'

    duration: { type: Number, default: 0 }, // Turns (0 = instant)
    chance: { type: Number, default: 1.0 }, // Proc chance (0.0-1.0)

    // Optional condition for effect to apply
    condition: {
        type: String,
        enum: [null, 'if_dead_exists', 'if_no_dead', 'if_killed_next_turn', 'target_frozen', 'target_hp_below_30'],
        default: null
    }
}, { _id: false });

const SkillSchema = new Schema({
    skillId: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    name: { type: String, required: true },
    description: { type: String, required: true },

    // Class & Level Requirements
    requiredClass: {
        type: String,
        enum: ['Assassin', 'Mage', 'Healer', 'Tank', 'Fighter', 'Tanker'], // Added Tanker for compatibility
        required: true
    },
    tier: {
        type: Number,
        required: true,
        enum: [0, 1, 2, 3], // 0=Base/Passive, 1=Lv10, 2=Lv20, 3=Lv30
        index: true
    },

    // Costs
    manaCost: {
        type: Number,
        default: 50,
        validate: {
            validator: function (v) { return v >= 0 && v <= 100; },
            message: 'Mana cost must be 0-100'
        }
    },
    baseCooldown: {
        type: Number,
        default: 2,
        min: 0,
        max: 10
    },

    // Targeting
    targetType: {
        type: String,
        enum: ['single', 'self', 'all_enemies', 'all_allies', 'ally_lowest_hp', 'dead_or_all', 'single_enemy'],
        default: 'single'
    },

    // Damage Calculation
    damageType: {
        type: String,
        enum: ['physical', 'magical', 'true'], // true = ignores defense
        default: 'physical'
    },
    scalingStat: {
        type: String,
        enum: ['atk', 'int', 'def', 'maxHp', 'str', 'agi', 'vit', 'per'],
        default: 'atk'
    },
    scalingMultiplier: {
        type: Number,
        default: 3.0,
        min: 0,
        max: 20.0
    },

    // Conditional Scaling (e.g., execute mechanics)
    conditionalScaling: {
        condition: {
            type: String,
            enum: [null, 'target_hp_below_30', 'self_missing_hp', 'target_hp_below_50'],
            default: null
        },
        bonusMultiplier: { type: Number, default: 0 } // Additional multiplier if condition met
    },

    // Status Effects
    effects: [EffectSchema],

    // Visual/UI
    element: {
        type: String,
        enum: ['Nature', 'Fire', 'Ice', 'Lightning', 'Dark', 'Light', 'Earth', 'Physical', 'Wind', 'Neutral'],
        default: 'Physical'
    },
    animation: { type: String, default: '{name} uses {skill}!' },
    emoji: { type: String, default: '⚔️' },

    // Combat log template (Legacy compatibility)
    combatLog: { type: String },

    // Metadata
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

// Indexes for efficient queries
SkillSchema.index({ requiredClass: 1, tier: 1 });

// Pre-save hook to update timestamp
SkillSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('Skill', SkillSchema);
