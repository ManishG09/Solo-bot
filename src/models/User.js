const mongoose = require('mongoose');

const HunterSkillSlotSchema = new mongoose.Schema({
    slot: { type: Number, required: true, min: 1, max: 3 },
    skillId: { type: String, required: true },
    unlockedAt: { type: Number, required: true },
    currentCooldown: { type: Number, default: 0 }
}, { _id: false });

const UserSchema = new mongoose.Schema({
    userId: { type: String, required: true, unique: true },
    username: { type: String, required: true },

    // Player Stats
    rank: { type: String, enum: ['F', 'E', 'D', 'C', 'B', 'A', 'S'], default: 'F' },
    jobClass: { type: String, default: 'None' }, // e.g., Necromancer, Shadow Monarch
    title: { type: String, default: 'None' }, // e.g., "Wolf Slayer"

    // Core Attributes
    stats: {
        strength: { type: Number, default: 10 },
        agility: { type: Number, default: 10 },
        intelligence: { type: Number, default: 10 },
        vitality: { type: Number, default: 10 },
        perception: { type: Number, default: 10 }
    },

    level: { type: Number, default: 1 },
    xp: { type: Number, default: 0 },
    attributePoints: { type: Number, default: 0 }, // Points gained per level
    gold: { type: Number, default: 100 },
    essenceStones: { type: Number, default: 0 }, // Premium gacha currency
    shadowFragments: { type: Number, default: 0 },
    totalWins: { type: Number, default: 0 },
    totalLosses: { type: Number, default: 0 },
    bankedXp: { type: Number, default: 0 }, // v1.2 Bank XP system
    pullsSinceSR: { type: Number, default: 0 }, // Gacha Pity (SR/SSR)
    pullsSinceUR: { type: Number, default: 0 },
    pullsSinceMythic: { type: Number, default: 0 },

    // Burn system safety
    canBurnHighRarity: { type: Boolean, default: false },
    lastBurnAt: { type: Date },
    isInBattle: { type: Boolean, default: false },
    stamina: { type: Number, default: 100 },
    lastStaminaUpdate: { type: Date, default: Date.now },

    // Gacha System
    pityCount: { type: Number, default: 0 }, // Pulls since last SSR
    monsterSlots: { type: Number, default: 1 }, // Unlocked squad slots (max 3)

    // Hunter Management
    activeHunterId: { type: Number },
    hunters: [{
        hunterId: { type: Number, required: true },
        instanceId: { type: Number }, // Instance ID for every specific copy
        name: { type: String },
        rarity: { type: String },
        type: { type: String },
        jobClass: { type: String, default: 'Fighter' },

        // Hunter Attributes (New)
        str: { type: Number, default: 10 },
        vit: { type: Number, default: 10 },
        agi: { type: Number, default: 10 },
        int: { type: Number, default: 10 },
        per: { type: Number, default: 10 },

        // Hunter Combat Stats (Derived/Cached)
        level: { type: Number, default: 1 },
        xp: { type: Number, default: 0 },
        maxHp: { type: Number },
        attack: { type: Number },
        defense: { type: Number },
        speed: { type: Number },
        specialPower: { type: Number },

        // NEW Skill System (3-slot)
        skills: {
            type: [HunterSkillSlotSchema],
            default: []
        },
        equippedSkillSlot: { type: Number, min: 1, max: 3, default: null },

        // Mana System
        manaRegen: {
            type: Number,
            default: function () {
                const baseRegen = 20;
                const classBonus = {
                    'Mage': 5,
                    'Assassin': 3,
                    'Healer': 2,
                    'Fighter': 0,
                    'Tank': -5,
                    'Tanker': -5
                };
                return baseRegen + (classBonus[this.jobClass] || 0);
            }
        },

        // Special Ability (LEGACY - keeping for compat during migration)
        specialAbility: {
            name: { type: String },
            description: { type: String },
            type: { type: String, default: 'single_damage' },
            value: { type: Number },
            target: { type: String, default: 'single_enemy' },
            duration: { type: Number, default: 0 },
            spCost: { type: Number, default: 100 }
        },

        // Passive Ability (Always Active)
        passive: {
            name: { type: String, default: 'Determination' },
            description: { type: String, default: 'Increases Attack by 5%.' },
            effect: { type: String, default: 'atk_boost_5' },
            value: { type: Number, default: 5 }
        },

        // Cooldown Tracking
        consecutiveHunts: { type: Number, default: 0 },
        cooldownUntil: { type: Date, default: Date.now },
        lastUsed: { type: Date },

        // Stats Tracking
        totalHunts: { type: Number, default: 0 },
        wins: { type: Number, default: 0 },
        losses: { type: Number, default: 0 },

        // Safety flags
        isLocked: { type: Boolean, default: false },

        // Ascension (Star System)
        ascension: { type: Number, default: 0 }, // 0-5 stars from dupes

        // Equipment (v1.4)
        equipment: {
            weapon: { type: String, default: null }, // itemId
            armor: { type: String, default: null },
            accessory: { type: String, default: null }
        },

        // Signature Skill (v1.5) - Unlocks at Level 10
        signatureSkill: {
            skillId: { type: Number },
            name: { type: String },
            unlockedAt: { type: Date }
        },

        acquiredAt: { type: Date, default: Date.now }
    }],

    // Necromancy / Extraction State
    lastKilled: {
        mobId: String,
        name: String,
        level: Number,
        timestamp: Date,
        attempts: { type: Number, default: 3 },
        canExtract: { type: Boolean, default: false } // Only true for Dungeon/Gate bosses
    },

    gateKeys: { type: Number, default: 0 }, // Start with 0 keys, awarded via starter pack

    // Hunt Cooldown System (20 hunts per cooldown)
    huntsUsed: { type: Number, default: 0 },
    cooldownUntil: { type: Date },

    // Legacy Daily Limits (for backward compatibility)
    dailyHuntsUsed: { type: Number, default: 0 },
    dailyHuntsMax: { type: Number, default: 10 },
    lastDailyReset: { type: Date, default: Date.now },
    lastDailyClaim: { type: Date, default: 0 },

    // Anti-Spam
    softBanUntil: { type: Date },

    // Tutorial System
    tutorialStep: {
        type: String,
        enum: ['start', 'arrived_hq', 'class_select', 'rank_revealed', 'training_complete',
            'first_gate', 'system_awakened', 'first_arise', 'complete'],
        default: 'start'
    },
    tutorialCompleted: { type: Boolean, default: false },
    tutorialStartedAt: { type: Date },
    systemAwakened: { type: Boolean, default: false },

    // User Inventory (v1.4)
    inventory: [{
        itemId: { type: String, unique: true, sparse: true },
        name: { type: String, required: true },
        type: { type: String, enum: ['Weapon', 'Armor', 'Accessory'], required: true },
        rarity: { type: String, enum: ['Common', 'Rare', 'SR', 'SSR'], required: true },
        stats: {
            strength: { type: Number, default: 0 },
            vitality: { type: Number, default: 0 },
            agility: { type: Number, default: 0 },
            intelligence: { type: Number, default: 0 },
            perception: { type: Number, default: 0 }
        },
        isEquipped: { type: Boolean, default: false },
        equippedTo: { type: Number, default: null }, // instanceId of Hunter
        acquiredAt: { type: Date, default: Date.now }
    }],

    // Association System  
    associationRank: { type: String, enum: ['F', 'E', 'D', 'C', 'B', 'A', 'S'], default: 'F' },
    hunterClass: { type: String, enum: ['Mage', 'Assassin', 'Tank', 'Fighter'], default: 'Fighter' },
    reputation: { type: Number, default: 0 },
    commendationMedals: { type: Number, default: 0 },
    gatesCleared: { type: Number, default: 0 },
    towerFloor: { type: Number, default: 0 }, // 0 = Hasn't entered. 1 = Floor 1 unlocked.
    towerTempBonus: {
        attack: { type: Number, default: 0 },
        defense: { type: Number, default: 0 },
        hp: { type: Number, default: 0 },
        expiresFloor: { type: Number, default: 0 }
    },
    licenseIssuedAt: { type: Date },

    // Shadows (Arise System)
    shadows: [{
        shadowId: { type: Number, required: true },
        name: { type: String },
        rarity: { type: String, enum: ['Common', 'Rare', 'Epic', 'Legendary'] },
        level: { type: Number, default: 1 },

        // Attributes (Scaled 80% of Monster)
        str: { type: Number, default: 10 },
        vit: { type: Number, default: 10 },
        agi: { type: Number, default: 10 },
        int: { type: Number, default: 10 },
        per: { type: Number, default: 10 },

        // Derived for caching
        maxHp: { type: Number },
        attack: { type: Number },
        defense: { type: Number },
        speed: { type: Number },

        acquiredAt: { type: Date, default: Date.now }
    }],

    shadowSquad: [{ type: mongoose.Schema.Types.ObjectId }],

    // Extraction Persistence
    lastDefeatedMonster: {
        monsterId: { type: Number },
        name: { type: String },
        rarity: { type: String },
        level: { type: Number },
        origin: { type: String }, // 'dungeon_break', 'mid_boss', etc.
        attributes: {
            str: { type: Number },
            vit: { type: Number },
            agi: { type: Number },
            int: { type: Number },
            per: { type: Number }
        },
        timestamp: { type: Date }
    },

    // Legacy Onboarding (for backward compatibility)
    isNewPlayer: { type: Boolean, default: true },
    newPlayerExpiresAt: { type: Date },

    // Hunter Switching
    lastSwitchAt: { type: Date },

    // Daily Quest System
    dailyQuest: {
        issuedAt: { type: Date },
        expiresAt: { type: Date },
        completedAt: { type: Date },
        claimed: { type: Boolean, default: false },
        tasks: [{
            id: { type: String }, // 'hunts', 'wins', 'gates'
            description: { type: String },
            target: { type: Number },
            progress: { type: Number, default: 0 },
            completed: { type: Boolean, default: false }
        }]
    },

    // Metadata
    createdAt: { type: Date, default: Date.now },
    lastActive: { type: Date, default: Date.now }
}, {
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Indexes for performance
UserSchema.index({ level: -1 }); // For leaderboards (descending)
UserSchema.index({ activeHunterId: 1 });

// Virtual for XP required to reach the next level moved to userService
// UserSchema.virtual('xpToNextLevel').get(function () {
//     return this.level * 100;
// });

// Helper to auto-unlock skills on level up
UserSchema.methods.checkAndUnlockHunterSkills = async function (hunter) {
    const Skill = mongoose.model('Skill');

    const unlockThresholds = [
        { level: 10, tier: 1, slot: 1 },
        { level: 20, tier: 2, slot: 2 },
        { level: 30, tier: 3, slot: 3 }
    ];

    let modified = false;
    for (const threshold of unlockThresholds) {
        if (hunter.level >= threshold.level) {
            // Check if already unlocked
            const hasSlot = (hunter.skills || []).find(s => s.slot === threshold.slot);
            if (hasSlot) continue;

            // Find skill for this class and tier
            const skill = await Skill.findOne({
                requiredClass: hunter.jobClass,
                tier: threshold.tier,
                isActive: true
            });

            if (skill) {
                if (!hunter.skills) hunter.skills = [];
                hunter.skills.push({
                    slot: threshold.slot,
                    skillId: skill.skillId,
                    unlockedAt: hunter.level,
                    currentCooldown: 0
                });
                modified = true;
                console.log(`???? ${hunter.name} unlocked ${skill.name} (Tier ${threshold.tier})`);
            }
        }
    }
    return modified;
};

// Migration Helper: Convert old signatureSkill to new format
UserSchema.methods.migrateHunterToNewSkillSystem = async function (hunter) {
    // If already has new skills, skip
    if (hunter.skills && hunter.skills.length > 0) return false;

    hunter.skills = [];

    // If has old signatureSkill, convert it
    if (hunter.signatureSkill && hunter.signatureSkill.skillId) {
        hunter.skills.push({
            slot: 1,
            skillId: `skill_${hunter.signatureSkill.skillId}`,
            unlockedAt: 10,
            currentCooldown: 0
        });
        console.log(`???? Migrated ${hunter.name}'s signature skill to slot 1`);
    }

    // Check for other unlocks based on level
    await this.checkAndUnlockHunterSkills(hunter);
    return true;
};

module.exports = mongoose.model('User', UserSchema);



