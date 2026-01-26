/**
 * Game Constants
 * Centralized configuration for easy balancing
 */

module.exports = {
    // Shop Prices
    PACK_COSTS: {
        BASIC: 200,
        PREMIUM: 500
    },

    // Pack Rarity Weights
    RARITY_WEIGHTS: {
        BASIC: { Common: 0.70, Rare: 0.25, Epic: 0.05 },
        PREMIUM: { Common: 0.50, Rare: 0.40, Epic: 0.10 }
    },

    // Cooldowns (in minutes)
    COOLDOWNS: {
        HUNT: [45, 60, 75, 90], // Based on consecutive hunts: 0, 1, 2, 3+
        SWITCH: 10,
        REROLL_COST: 50
    },

    // Daily Limits
    DAILY_LIMITS: {
        HUNTS_NORMAL: 10,
        HUNTS_NEW_PLAYER: 20,
        NEW_PLAYER_DURATION: 24 * 60 * 60 * 1000 // 24 hours in ms
    },

    // Battle Settings
    BATTLE: {
        MAX_TURNS: 12,
        SP_REGEN_RATE: 0.10, // 10% per turn
        DODGE_RATE_PER_5_SPEED: 0.02, // 2% per 5 speed difference
        MAX_DODGE_CHANCE: 0.20, // 20% max
        DOUBLE_ATTACK_SPEED_DIFF: 10,
        DOUBLE_ATTACK_CHANCE: 0.30, // 30%
        DAMAGE_ATK_MULTIPLIER: 0.8,
        DAMAGE_DEF_MULTIPLIER: 0.5,
        MIN_DAMAGE: 1
    },

    // Type Effectiveness Chart
    TYPE_CHART: {
        Fire: { Nature: 1.5, Water: 0.67 },
        Water: { Fire: 1.5, Nature: 0.67 },
        Nature: { Water: 1.5, Fire: 0.67 },
        Light: { Dark: 1.5 },
        Dark: { Light: 1.5 }
    },

    // Leveling
    LEVELING: {
        XP_PER_LEVEL: 100, // Player XP needed per level
        HUNTER_XP_PER_LEVEL: 100, // Hunter XP needed per level
        HUNTER_STAT_GAINS: {
            HP: 15,
            ATK: 3,
            DEF: 2,
            SPD: 1,
            SP: 2
        }
    },

    // Rewards
    REWARDS: {
        STARTING_GOLD: 100,
        WIN_BASE_GOLD: 15,
        WIN_GOLD_PER_LEVEL: 5,
        WIN_BASE_XP: 20,
        WIN_XP_PER_LEVEL: 10,
        LOSS_GOLD: 5,
        LOSS_XP: 5
    },

    // Collection
    COLLECTION: {
        MAX_HUNTERS: 50 // Maximum hunters a player can own
    },

    // Interaction Timeouts
    TIMEOUTS: {
        BATTLE_PREP: 60000, // 60 seconds
        TURN_DELAY: 4000, // 4 seconds between turns
        PREP_DELAY: 2000 // 2 seconds before battle starts
    }
};
