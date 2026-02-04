/**
 * Game Constants
 * Centralized configuration for easy balancing
 */

module.exports = {
    // UI Visuals
    COLORS: {
        SYSTEM_BLUE: '#1e90ff',
        SUCCESS_GREEN: '#2ecc71',
        DANGER_RED: '#e74c3c',
        WARNING_YELLOW: '#f1c40f',
        BOSS_PURPLE: '#9b59b6',
        BATTLE_ORANGE: '#e67e22'
    },

    // Rank System (F to S progression)
    RANKS: ['F', 'E', 'D', 'C', 'B', 'A', 'S'],

    // Stamina base by rank
    STAMINA_BASE: {
        F: 50,
        E: 60,
        D: 75,
        C: 90,
        B: 110,
        A: 130,
        S: 150
    },

    // Rank-up requirements
    RANK_REQUIREMENTS: {
        F: { level: 5, gates: 5, tower: 5, gold: 1000 },
        E: { level: 12, gates: 20, tower: 15, gold: 10000 },
        D: { level: 20, gates: 50, tower: 30, gold: 30000 },
        C: { level: 35, gates: 100, tower: 50, gold: 75000 },
        B: { level: 50, gates: 200, tower: 75, gold: 200000 },
        A: { level: 70, gates: 500, tower: 100, gold: 500000 }
    },

    // Rank modifiers for scaling
    RANK_MODIFIERS: {
        F: 1.0,
        E: 1.1,
        D: 1.2,
        C: 1.35,
        B: 1.5,
        A: 1.7,
        S: 2.0
    },

    // Stamina costs by activity
    STAMINA_COSTS: {
        HUNT: 5,
        GATE_F: 10,
        GATE_E: 15,
        GATE_D: 25,
        GATE_C: 40,
        GATE_B: 60,
        GATE_A: 80,
        GATE_S: 100,
        TOWER: 3
    },

    ICONS: {
        MAGE: '🔮',
        ASSASSIN: '🗡️',
        TANK: '🛡️',
        FIGHTER: '⚔️',
        HEALER: '🌿',
        RANGER: '🏹',
        FIRE: '🔥',
        WATER: '💧',
        NATURE: '🌿',
        LIGHT: '✨',
        DARK: '🌑'
    },

    // Combat Stats (ANTIGRAVITY CORE v1.2)
    RARITY_MULTIPLIERS: {
        C: 1.00,
        R: 1.20,
        SR: 1.60,
        SSR: 2.00,
        UR: 2.60,
        MYTHIC: 3.40
    },

    // Rarity Weights for Pack/Hunter Rolling
    RARITY_WEIGHTS: {
        BASIC: {
            Common: 0.70,  // 70%
            Rare: 0.25,    // 25%
            Epic: 0.05     // 5%
        },
        PREMIUM: {
            Common: 0.50,  // 50%
            Rare: 0.35,    // 35%
            Epic: 0.15     // 15%
        }
    },

    STAT_BIAS: {
        HUNTER: 1.0,
        SHADOW_SOLO: 0.8,
        SHADOW_RAID: 1.1,
        MONSTER: 1.0,
        RAID_BOSS: 1.2
    },

    // Gacha System (Phase 1)
    GACHA: {
        // Pull costs
        SINGLE_PULL_COST: 100, // Essence Stones
        MULTI_PULL_COST: 900, // 10 pulls for price of 9
        MULTI_PULL_COUNT: 10,

        // Rates (must sum to 1.0)
        RATES: {
            C: 0.60,       // 60%
            R: 0.25,       // 25%
            SR: 0.10,      // 10%
            SSR: 0.04,     // 4%
            UR: 0.009,     // 0.9%
            MYTHIC: 0.001  // 0.1%
        },

        // Pity system
        PITY_SR: 50,      // Guaranteed SR at 50 pulls (0-49 -> 50th)
        PITY_UR: 200,     // Guaranteed UR at 200 pulls (0-199 -> 200th)
        PITY_MYTHIC: 500, // Guaranteed MYTHIC at 500 pulls (0-499 -> 500th)

        // Ascension bonuses per star
        ASCENSION_STAT_BONUS: 0.05, // +5% stats per star
        MAX_ASCENSION: 5,

        // Daily free pulls
        DAILY_FREE_PULLS: 1
    },

    // Association System
    ASSOCIATION: {
        RANK_STARS: { F: 0, E: 1, D: 2, C: 3, B: 4, A: 5, S: 6 },
        RANK_WEIGHTS: { F: 1.0, E: 0.0, D: 0.0, C: 0.0, B: 0.0, A: 0.0, S: 0.0 },
        RETEST_COST: 500,
        RETEST_MIN_LEVEL: 15,
        RANK_REQUIREMENTS: {
            E: { level: 1, gold: 0, gates: 0, floor: 0 }, // Starting point
            D: { level: 12, gold: 10000, gates: 20, floor: 15 },
            C: { level: 20, gold: 30000, gates: 50, floor: 30 },
            B: { level: 35, gold: 75000, gates: 100, floor: 50 },
            A: { level: 50, gold: 200000, gates: 200, floor: 75 },
            S: { level: 70, gold: 500000, gates: 500, floor: 100 }
        }
    },

    // Progression
    PROGRESSION: {
        CURRENT_LEVEL_CAP: 30,
        DAILY_REWARDS_MULTIPLIER: {
            F: 1.0,
            E: 1.2,
            D: 1.5,
            C: 1.8,
            B: 2.2,
            A: 2.6,
            S: 3.0
        }
    },

    // Tower
    TOWER: {
        SCALING: 0.06 // 6% per floor
    },

    // Stamina System (v1.3)
    STAMINA: {
        BASE_MAX: 100,
        PER_LEVEL: 5,
        REGEN_MINUTES: 5,
        COSTS: {
            HUNT: 10,
            GATE_E: 20,
            GATE_D: 30,
            GATE_C: 40,
            GATE_B: 60,
            GATE_A: 80,
            GATE_S: 100
        }
    },

    // Legacy Cooldowns (Deprecating)
    COOLDOWNS: {
        SWITCH: 10,
        REROLL_COST: 50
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
        MIN_DAMAGE: 1,
        BASE_SCALAR: 2200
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
        BASE_XP: 100,
        GROWTH_FACTOR: 1.45, // Exponential growth
        HUNTER_XP_PER_LEVEL: 100, // Hunter XP remains linear for now or scales differently
        HUNTER_STAT_GAINS: {
            HP: 15,
            ATK: 3,
            DEF: 2,
            SPD: 1,
            SP: 2
        }
    },

    // Item System (v1.4 Foundation)
    ITEMS: {
        DROP_CHANCE: {
            HUNT: 0.12,
            GATE: 0.30
        },
        LEVEL_REQUIREMENTS: {
            COMMON: 1,
            RARE: 10,
            SR: 20,
            SSR: 30
        },
        STAT_BUDGETS: {
            COMMON: 4,
            RARE: 8,
            SR: 12,
            SSR: 16
        },
        TYPES: ['Weapon', 'Armor', 'Accessory'],
        RARITIES: ['Common', 'Rare', 'SR', 'SSR'],
        MAX_STATS_PER_ITEM: 2,
        SINGLE_STAT_MAX_RATIO: 0.70
    },

    // Shop Settings
    PACK_COSTS: {
        BASIC: 200,
        PREMIUM: 500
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
        TURN_DELAY: 5000, // 5 seconds between turns (readability)
        PREP_DELAY: 2000, // 2 seconds before battle starts
        TUTORIAL_BUTTON: 300000 // 5 minutes for tutorial buttons
    },

    // Tutorial System
    TUTORIAL: {
        STEPS: {
            START: 'start',
            ARRIVED_HQ: 'arrived_hq',
            CLASS_SELECT: 'class_select',
            RANK_REVEALED: 'rank_revealed',
            TRAINING_COMPLETE: 'training_complete',
            FIRST_GATE: 'first_gate',
            SYSTEM_AWAKENED: 'system_awakened',
            FIRST_ARISE: 'first_arise',
            COMPLETE: 'complete'
        },
        TRAINING_ENEMY: {
            name: 'Goblin Warrior',
            emoji: '👹',
            type: 'Nature',
            hp: 80,
            attack: 8,
            defense: 4,
            speed: 10,
            specialPower: 10
        },
        STARTER_PACK: {
            GOLD: 200,
            GATE_KEYS: 5,
            HEALING_POTIONS: 1
        },
        REWARDS: {
            TRAINING_XP: 50,
            TRAINING_GOLD: 15,
            TRAINING_KEYS: 0
        }
    },

    // Hunter Classes (selected during onboarding)
    CLASSES: {
        Mage: { hp: 0.8, attack: 1.4, defense: 0.7, speed: 1.1, description: 'High magic damage, fragile' },
        Assassin: { hp: 0.85, attack: 1.2, defense: 0.8, speed: 1.3, description: 'Fast and deadly, low defense' },
        Tank: { hp: 1.4, attack: 0.7, defense: 1.4, speed: 0.8, description: 'High HP & DEF, slow' },
        Fighter: { hp: 1.0, attack: 1.0, defense: 1.0, speed: 1.0, description: 'Balanced all-rounder' }
    },

    // Visual Assets
    ASSETS: {
        DEFAULT_BATTLE_IMAGE: 'https://i.imgur.com/1kRWzbh.jpeg'
    },

    // Reputation Tiers
    REPUTATION: {
        GAINS: {
            GATE_CLEAR: 10,
            ARISE_SUCCESS: 5,
            DAILY_LOGIN: 2
        },
        TIERS: {
            0: 'Novice',
            100: 'Trusted',
            500: 'Elite',
            1000: 'Veteran',
            2500: 'Master',
            5000: 'Legend'
        }
    },

    // Arise System
    ARISE: {
        BASE_SUCCESS_RATE: 0.50,
        SHADOW_HP_RATIO: 0.70,
        UNLOCK_LEVEL: 5,
        FIRST_ARISE_GUARANTEED: true
    },

    // Gate System
    GATES: {
        F: [
            { id: 'F-1', name: "Rat Burrow", boss: { name: 'Giant Rat', emoji: '🐀', type: 'Nature', hpMod: 1.10, atkMod: 1.05, defMod: 1.00, speedMod: 1.1, baseHp: 40, baseAtk: 6, baseDef: 2, baseSpeed: 12 } },
            { id: 'F-2', name: "Insect Hive", boss: { name: 'Queen Beetle', emoji: '🪲', type: 'Nature', hpMod: 1.15, atkMod: 1.00, defMod: 1.10, speedMod: 0.9, baseHp: 50, baseAtk: 5, baseDef: 4, baseSpeed: 8 } },
            { id: 'F-3', name: "Abandoned Mine", boss: { name: 'Cave Crawler', emoji: '🕷️', type: 'Dark', hpMod: 1.08, atkMod: 1.08, defMod: 0.95, speedMod: 1.0, baseHp: 35, baseAtk: 7, baseDef: 2, baseSpeed: 10 } }
        ],
        E: [
            { id: 'E-1', name: "Goblin's Lair", boss: { name: 'Goblin Chief', emoji: '👹', type: 'Nature', hpMod: 1.20, atkMod: 1.10, defMod: 1.05, speedMod: 1.0, baseHp: 80, baseAtk: 12, baseDef: 3, baseSpeed: 15 } },
            { id: 'E-2', name: "Slime Cavern", boss: { name: 'King Slime', emoji: '💧', type: 'Water', hpMod: 1.15, atkMod: 1.05, defMod: 1.15, speedMod: 0.9, baseHp: 70, baseAtk: 10, baseDef: 5, baseSpeed: 12 } },
            { id: 'E-3', name: "Spider Nest", boss: { name: 'Brood Mother', emoji: '🕷️', type: 'Nature', hpMod: 1.10, atkMod: 1.15, defMod: 1.00, speedMod: 1.1, baseHp: 45, baseAtk: 10, baseDef: 1, baseSpeed: 14 } },
            { id: 'E-4', name: "Skeleton Crypt", boss: { name: 'Bone Lord', emoji: '💀', type: 'Dark', hpMod: 1.18, atkMod: 1.08, defMod: 1.10, speedMod: 0.95, baseHp: 55, baseAtk: 9, baseDef: 2, baseSpeed: 10 } },
            { id: 'E-5', name: "Rat Warren", boss: { name: 'Rat King', emoji: '🐀', type: 'Nature', hpMod: 1.05, atkMod: 1.12, defMod: 0.95, speedMod: 1.15, baseHp: 50, baseAtk: 8, baseDef: 2, baseSpeed: 12 } }
        ],
        D: [
            { id: 'D-1', name: "Imp's Domain", boss: { name: 'Demon Imp', emoji: '😈', type: 'Dark', hpMod: 1.25, atkMod: 1.20, defMod: 1.10, speedMod: 1.1, baseHp: 90, baseAtk: 15, baseDef: 4, baseSpeed: 18 } },
            { id: 'D-2', name: "Fire Temple", boss: { name: 'Flame Guardian', emoji: '🔥', type: 'Fire', hpMod: 1.30, atkMod: 1.25, defMod: 1.15, speedMod: 1.0, baseHp: 85, baseAtk: 16, baseDef: 3, baseSpeed: 20 } }
        ],
        C: [
            { id: 'C-1', name: "Ogre Citadel", boss: { name: 'Ogre Brute', emoji: '👹', type: 'Fighter', hpMod: 1.35, atkMod: 1.30, defMod: 1.20, speedMod: 1.0, baseHp: 120, baseAtk: 22, baseDef: 8, baseSpeed: 20 } }
        ],
        B: [
            { id: 'B-1', name: "Vampire Manor", boss: { name: 'Vampire Lord', emoji: '🧛', type: 'Dark', hpMod: 1.40, atkMod: 1.40, defMod: 1.15, speedMod: 1.3, baseHp: 180, baseAtk: 35, baseDef: 12, baseSpeed: 35 } }
        ],
        A: [
            { id: 'A-1', name: "Dragon Roost", boss: { name: 'Wyvern', emoji: '🐲', type: 'Fire', hpMod: 1.50, atkMod: 1.50, defMod: 1.30, speedMod: 1.2, baseHp: 300, baseAtk: 50, baseDef: 25, baseSpeed: 40 } }
        ],
        S: [
            { id: 'S-1', name: "Demon Castle", boss: { name: 'Demon King', emoji: '👿', type: 'Dark', hpMod: 1.80, atkMod: 1.80, defMod: 1.50, speedMod: 1.5, baseHp: 600, baseAtk: 100, baseDef: 50, baseSpeed: 60 } }
        ]
    },

    GATE_REWARDS: {
        XP_MULTIPLIER: 2.0,
        GOLD_MULTIPLIER: 2.0
    },

    // Shadow Fragment System
    FRAGMENT_REWARDS: {
        SINGLE_PULL: { min: 1, max: 3 },
        MULTI_PULL: { min: 10, max: 30 }
    },
    SHADOW_PACK_COST: 200,
    SHADOW_PACK: {
        RATES: { Common: 0.50, Rare: 0.35, Epic: 0.13, Legendary: 0.02 },
        POOL: {
            Common: ['Goblin Soldier', 'Skeleton Grunt', 'Slime'],
            Rare: ['Orc Warrior', 'Flame Imp', 'Ice Wolf'],
            Epic: ['Shadow Knight', 'Phoenix Hatchling', 'Stone Golem'],
            Legendary: ['Dungeon Break Boss (Weakened)']
        }
    },

    KEY_DROP_CHANCE: 0.40,

    // Daily Quest System
    DAILY_QUEST: {
        DURATION_HOURS: 24,
        REWARDS: {
            GOLD: 150,
            XP: 50,
            KEYS: 2
        },
        TASKS: [
            { id: 'hunts', description: 'Complete 3 Hunts', target: 3 },
            { id: 'wins', description: 'Win 2 Battles', target: 2 },
            { id: 'gates', description: 'Clear 1 Gate', target: 1 }
        ]
    },
    DAILY_LIMITS: {
        NEW_PLAYER_DURATION: 24 * 60 * 60 * 1000 // 24 hours
    },

    // Monster Slot Unlocks (by player level)
    MONSTER_SLOTS: {
        1: 1,  // Level 1: 1 slot
        10: 2, // Level 10: 2 slots  
        20: 3  // Level 20: 3 slots (max)
    }
};
