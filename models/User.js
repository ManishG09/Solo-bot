const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    userId: { type: String, required: true, unique: true },
    username: { type: String, required: true },

    // Player Stats
    level: { type: Number, default: 1 },
    xp: { type: Number, default: 0 },
    gold: { type: Number, default: 100 },
    totalWins: { type: Number, default: 0 },
    totalLosses: { type: Number, default: 0 },

    // Hunter Management
    activeHunterId: { type: Number },
    hunters: [{
        hunterId: { type: Number, required: true },
        name: { type: String },
        rarity: { type: String },
        type: { type: String },

        // Hunter Stats
        level: { type: Number, default: 1 },
        xp: { type: Number, default: 0 },
        maxHp: { type: Number },
        attack: { type: Number },
        defense: { type: Number },
        speed: { type: Number },
        specialPower: { type: Number },
        specialAbility: {
            name: { type: String },
            description: { type: String },
            procRate: { type: Number },
            damageMultiplier: { type: Number },
            spCost: { type: Number }
        },

        // Cooldown Tracking
        consecutiveHunts: { type: Number, default: 0 },
        cooldownUntil: { type: Date, default: Date.now },
        lastUsed: { type: Date },

        // Stats Tracking
        totalHunts: { type: Number, default: 0 },
        wins: { type: Number, default: 0 },
        losses: { type: Number, default: 0 },

        acquiredAt: { type: Date, default: Date.now }
    }],

    // Daily Limits
    dailyHuntsUsed: { type: Number, default: 0 },
    dailyHuntsMax: { type: Number, default: 10 },
    lastDailyReset: { type: Date, default: Date.now },

    // Anti-Spam
    softBanUntil: { type: Date },

    // Onboarding
    isNewPlayer: { type: Boolean, default: true },
    newPlayerExpiresAt: { type: Date },
    tutorialCompleted: { type: Boolean, default: false },

    // Hunter Switching
    lastSwitchAt: { type: Date },

    // Metadata
    createdAt: { type: Date, default: Date.now },
    lastActive: { type: Date, default: Date.now }
}, {
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Indexes for performance
UserSchema.index({ userId: 1 }, { unique: true });
UserSchema.index({ activeHunterId: 1 });

// Virtual for XP required to reach the next level
UserSchema.virtual('xpToNextLevel').get(function () {
    return this.level * 100;
});

module.exports = mongoose.model('User', UserSchema);
