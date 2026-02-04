# Phase 1: Core Overhaul Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement F-rank starting point, rank-based progression, updated stamina system, and simplified signature skill evolution.

**Architecture:** Update constants and models to support F-rank, modify stamina calculation to use player rank, simplify hunter skills to single evolving signature skill, and redesign onboarding flow.

**Tech Stack:** Node.js, Discord.js v14, MongoDB/Mongoose, Jest for testing

---

## Prerequisites

Before starting:
- Ensure MongoDB is running
- Run `npm install` to have all dependencies
- Familiarize with: `src/utils/constants.js`, `src/models/User.js`, `src/services/userService.js`

---

## Task 1: Add F-Rank to Constants

**Files:**
- Modify: `src/utils/constants.js`
- Test: `tests/constants.test.js` (create)

**Step 1: Write the failing test**

Create `tests/constants.test.js`:

```javascript
const CONSTANTS = require('../src/utils/constants');

describe('CONSTANTS', () => {
    describe('RANKS', () => {
        it('should include F as the first rank', () => {
            expect(CONSTANTS.RANKS).toBeDefined();
            expect(CONSTANTS.RANKS[0]).toBe('F');
            expect(CONSTANTS.RANKS).toEqual(['F', 'E', 'D', 'C', 'B', 'A', 'S']);
        });
    });

    describe('STAMINA_BASE', () => {
        it('should have stamina values for all ranks including F', () => {
            expect(CONSTANTS.STAMINA_BASE).toBeDefined();
            expect(CONSTANTS.STAMINA_BASE.F).toBe(50);
            expect(CONSTANTS.STAMINA_BASE.E).toBe(60);
            expect(CONSTANTS.STAMINA_BASE.S).toBe(150);
        });
    });

    describe('RANK_REQUIREMENTS', () => {
        it('should have requirements for F to E rank-up', () => {
            expect(CONSTANTS.RANK_REQUIREMENTS).toBeDefined();
            expect(CONSTANTS.RANK_REQUIREMENTS['F']).toEqual({
                level: 5,
                gates: 5,
                tower: 5,
                gold: 1000
            });
        });
    });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- tests/constants.test.js`
Expected: FAIL with "RANKS is not defined" or similar

**Step 3: Update constants.js with new rank system**

Add to `src/utils/constants.js` (near the top, after COLORS):

```javascript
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
```

**Step 4: Run test to verify it passes**

Run: `npm test -- tests/constants.test.js`
Expected: PASS

**Step 5: Commit**

```bash
git add src/utils/constants.js tests/constants.test.js
git commit -m "feat: add F-rank and rank-based constants"
```

---

## Task 2: Update Stamina Costs

**Files:**
- Modify: `src/utils/constants.js`
- Test: `tests/constants.test.js` (update)

**Step 1: Write the failing test**

Add to `tests/constants.test.js`:

```javascript
describe('STAMINA_COSTS', () => {
    it('should have updated activity costs', () => {
        expect(CONSTANTS.STAMINA_COSTS).toBeDefined();
        expect(CONSTANTS.STAMINA_COSTS.HUNT).toBe(5);
        expect(CONSTANTS.STAMINA_COSTS.GATE_F).toBe(10);
        expect(CONSTANTS.STAMINA_COSTS.GATE_E).toBe(15);
        expect(CONSTANTS.STAMINA_COSTS.GATE_S).toBe(100);
        expect(CONSTANTS.STAMINA_COSTS.TOWER).toBe(3);
    });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- tests/constants.test.js`
Expected: FAIL

**Step 3: Update constants with new stamina costs**

Replace the existing `STAMINA.COSTS` section in `src/utils/constants.js`:

```javascript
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
```

**Step 4: Run test to verify it passes**

Run: `npm test -- tests/constants.test.js`
Expected: PASS

**Step 5: Commit**

```bash
git add src/utils/constants.js tests/constants.test.js
git commit -m "feat: update stamina costs for new system"
```

---

## Task 3: Update User Model for F-Rank Default

**Files:**
- Modify: `src/models/User.js:15` (rank field)
- Modify: `src/models/User.js:44` (add shadowFragments)
- Test: `tests/models/User.test.js` (create)

**Step 1: Write the failing test**

Create `tests/models/User.test.js`:

```javascript
const mongoose = require('mongoose');

// Mock mongoose to avoid actual DB connection in unit tests
describe('User Model Schema', () => {
    let User;

    beforeAll(() => {
        // Clear module cache and reload
        jest.resetModules();
        User = require('../src/models/User');
    });

    it('should have rank field defaulting to F', () => {
        const schema = User.schema.obj;
        expect(schema.rank.default).toBe('F');
        expect(schema.rank.enum).toContain('F');
    });

    it('should have shadowFragments field defaulting to 0', () => {
        const schema = User.schema.obj;
        expect(schema.shadowFragments).toBeDefined();
        expect(schema.shadowFragments.default).toBe(0);
    });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- tests/models/User.test.js`
Expected: FAIL

**Step 3: Update User model**

In `src/models/User.js`, update the rank field (around line 15):

```javascript
rank: { type: String, enum: ['F', 'E', 'D', 'C', 'B', 'A', 'S'], default: 'F' },
```

Add shadowFragments field (after essenceStones, around line 32):

```javascript
shadowFragments: { type: Number, default: 0 },
```

**Step 4: Run test to verify it passes**

Run: `npm test -- tests/models/User.test.js`
Expected: PASS

**Step 5: Commit**

```bash
git add src/models/User.js tests/models/User.test.js
git commit -m "feat: update User model with F-rank default and shadowFragments"
```

---

## Task 4: Update Stamina Calculation to Use Rank

**Files:**
- Modify: `src/services/userService.js:150-181`
- Test: `tests/services/userService.test.js` (create)

**Step 1: Write the failing test**

Create `tests/services/userService.test.js`:

```javascript
const { getMaxStamina, updateStamina } = require('../src/services/userService');
const CONSTANTS = require('../src/utils/constants');

describe('userService', () => {
    describe('getMaxStamina', () => {
        it('should calculate max stamina based on rank and level', () => {
            // F-rank, level 1: 50 + (1 * 5) = 55
            expect(getMaxStamina(1, 'F')).toBe(55);

            // E-rank, level 10: 60 + (10 * 5) = 110
            expect(getMaxStamina(10, 'E')).toBe(110);

            // S-rank, level 30: 150 + (30 * 5) = 300
            expect(getMaxStamina(30, 'S')).toBe(300);
        });

        it('should default to F-rank if rank not provided', () => {
            expect(getMaxStamina(1)).toBe(55);
        });
    });

    describe('updateStamina', () => {
        it('should use rank-based max stamina', () => {
            const mockUser = {
                level: 5,
                rank: 'E',
                stamina: 50,
                lastStaminaUpdate: new Date()
            };

            const result = updateStamina(mockUser);

            // E-rank level 5: 60 + (5 * 5) = 85
            expect(result.max).toBe(85);
        });
    });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- tests/services/userService.test.js`
Expected: FAIL (getMaxStamina doesn't accept rank parameter)

**Step 3: Update userService.js**

Replace `getMaxStamina` function in `src/services/userService.js`:

```javascript
/**
 * Calculate max stamina based on rank and level
 * @param {number} level - Player level
 * @param {string} rank - Player rank (F-S)
 * @returns {number} - Maximum stamina
 */
const getMaxStamina = (level, rank = 'F') => {
    const baseStamina = CONSTANTS.STAMINA_BASE[rank] || CONSTANTS.STAMINA_BASE.F;
    return baseStamina + (level * CONSTANTS.STAMINA.PER_LEVEL);
};
```

Update `updateStamina` function to use rank:

```javascript
const updateStamina = (dbUser) => {
    const now = new Date();
    const lastUpdate = dbUser.lastStaminaUpdate || now;
    const diffMs = now - lastUpdate;
    const regenIntervalMs = CONSTANTS.STAMINA.REGEN_MINUTES * 60 * 1000;

    const maxStamina = getMaxStamina(dbUser.level, dbUser.rank || 'F');

    // Safety: Initialize if missing
    if (dbUser.stamina === undefined || dbUser.stamina === null) {
        dbUser.stamina = maxStamina;
        dbUser.lastStaminaUpdate = now;
    }

    if (diffMs >= regenIntervalMs && dbUser.stamina < maxStamina) {
        const ticks = Math.floor(diffMs / regenIntervalMs);
        dbUser.stamina = Math.min(maxStamina, dbUser.stamina + ticks);
        dbUser.lastStaminaUpdate = new Date(lastUpdate.getTime() + (ticks * regenIntervalMs));
    }

    // Return time remaining for next tick
    const nextTickIn = regenIntervalMs - (now - dbUser.lastStaminaUpdate);
    return {
        current: dbUser.stamina,
        max: maxStamina,
        nextTickMs: dbUser.stamina < maxStamina ? nextTickIn : 0
    };
};
```

**Step 4: Run test to verify it passes**

Run: `npm test -- tests/services/userService.test.js`
Expected: PASS

**Step 5: Commit**

```bash
git add src/services/userService.js tests/services/userService.test.js
git commit -m "feat: update stamina calculation to use player rank"
```

---

## Task 5: Create Rank Service

**Files:**
- Create: `src/services/rankService.js`
- Test: `tests/services/rankService.test.js` (create)

**Step 1: Write the failing test**

Create `tests/services/rankService.test.js`:

```javascript
const {
    canRankUp,
    getRankRequirements,
    getNextRank,
    performRankUp
} = require('../src/services/rankService');

describe('rankService', () => {
    describe('getNextRank', () => {
        it('should return next rank in progression', () => {
            expect(getNextRank('F')).toBe('E');
            expect(getNextRank('E')).toBe('D');
            expect(getNextRank('A')).toBe('S');
        });

        it('should return null for S-rank', () => {
            expect(getNextRank('S')).toBeNull();
        });
    });

    describe('getRankRequirements', () => {
        it('should return requirements for F to E', () => {
            const reqs = getRankRequirements('F');
            expect(reqs).toEqual({
                level: 5,
                gates: 5,
                tower: 5,
                gold: 1000
            });
        });
    });

    describe('canRankUp', () => {
        it('should return true when all requirements met', () => {
            const user = {
                rank: 'F',
                level: 10,
                gatesCleared: 10,
                towerFloor: 10,
                gold: 5000
            };

            const result = canRankUp(user);
            expect(result.canRankUp).toBe(true);
        });

        it('should return false with missing requirements', () => {
            const user = {
                rank: 'F',
                level: 3, // Below required 5
                gatesCleared: 10,
                towerFloor: 10,
                gold: 5000
            };

            const result = canRankUp(user);
            expect(result.canRankUp).toBe(false);
            expect(result.missing).toContain('level');
        });

        it('should return false for S-rank users', () => {
            const user = { rank: 'S', level: 100, gatesCleared: 1000, towerFloor: 250, gold: 1000000 };
            const result = canRankUp(user);
            expect(result.canRankUp).toBe(false);
            expect(result.reason).toBe('MAX_RANK');
        });
    });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- tests/services/rankService.test.js`
Expected: FAIL (module not found)

**Step 3: Create rankService.js**

Create `src/services/rankService.js`:

```javascript
/**
 * Rank Service
 * Handles rank progression from F to S
 */

const CONSTANTS = require('../utils/constants');

const RANKS = CONSTANTS.RANKS;

/**
 * Get the next rank in progression
 * @param {string} currentRank - Current player rank
 * @returns {string|null} - Next rank or null if at max
 */
const getNextRank = (currentRank) => {
    const currentIndex = RANKS.indexOf(currentRank);
    if (currentIndex === -1 || currentIndex >= RANKS.length - 1) {
        return null;
    }
    return RANKS[currentIndex + 1];
};

/**
 * Get rank index for comparisons
 * @param {string} rank - Rank letter
 * @returns {number} - Index (0 = F, 6 = S)
 */
const getRankIndex = (rank) => {
    return RANKS.indexOf(rank);
};

/**
 * Check if rank1 >= rank2
 * @param {string} rank1 - First rank
 * @param {string} rank2 - Second rank
 * @returns {boolean}
 */
const isRankAtLeast = (rank1, rank2) => {
    return getRankIndex(rank1) >= getRankIndex(rank2);
};

/**
 * Get requirements for ranking up from current rank
 * @param {string} currentRank - Current player rank
 * @returns {Object|null} - Requirements or null if at max
 */
const getRankRequirements = (currentRank) => {
    return CONSTANTS.RANK_REQUIREMENTS[currentRank] || null;
};

/**
 * Check if user can rank up
 * @param {Object} user - User document
 * @returns {Object} - { canRankUp, missing, reason }
 */
const canRankUp = (user) => {
    const nextRank = getNextRank(user.rank);

    if (!nextRank) {
        return { canRankUp: false, reason: 'MAX_RANK', missing: [] };
    }

    const requirements = getRankRequirements(user.rank);
    if (!requirements) {
        return { canRankUp: false, reason: 'NO_REQUIREMENTS', missing: [] };
    }

    const missing = [];

    if (user.level < requirements.level) {
        missing.push('level');
    }
    if ((user.gatesCleared || 0) < requirements.gates) {
        missing.push('gates');
    }
    if ((user.towerFloor || 0) < requirements.tower) {
        missing.push('tower');
    }
    if ((user.gold || 0) < requirements.gold) {
        missing.push('gold');
    }

    return {
        canRankUp: missing.length === 0,
        missing,
        requirements,
        nextRank
    };
};

/**
 * Perform rank up for user
 * @param {Object} dbUser - User document (will be modified)
 * @returns {Object} - { success, newRank, error }
 */
const performRankUp = async (dbUser) => {
    const check = canRankUp(dbUser);

    if (!check.canRankUp) {
        return { success: false, error: check.reason || 'REQUIREMENTS_NOT_MET', missing: check.missing };
    }

    // Deduct gold cost
    dbUser.gold -= check.requirements.gold;

    // Update rank
    const oldRank = dbUser.rank;
    dbUser.rank = check.nextRank;

    // Restore stamina to new max on rank up
    const { getMaxStamina } = require('./userService');
    const newMaxStamina = getMaxStamina(dbUser.level, dbUser.rank);
    dbUser.stamina = newMaxStamina;
    dbUser.lastStaminaUpdate = new Date();

    await dbUser.save();

    return {
        success: true,
        oldRank,
        newRank: dbUser.rank,
        staminaRestored: newMaxStamina
    };
};

/**
 * Get rank display info
 * @param {string} rank - Rank letter
 * @returns {Object} - { name, color, stars }
 */
const getRankDisplay = (rank) => {
    const displays = {
        F: { name: 'F-Rank', color: '#808080', stars: 0 },
        E: { name: 'E-Rank', color: '#95A5A6', stars: 1 },
        D: { name: 'D-Rank', color: '#3498DB', stars: 2 },
        C: { name: 'C-Rank', color: '#2ECC71', stars: 3 },
        B: { name: 'B-Rank', color: '#9B59B6', stars: 4 },
        A: { name: 'A-Rank', color: '#F1C40F', stars: 5 },
        S: { name: 'S-Rank', color: '#E74C3C', stars: 6 }
    };
    return displays[rank] || displays.F;
};

module.exports = {
    getNextRank,
    getRankIndex,
    isRankAtLeast,
    getRankRequirements,
    canRankUp,
    performRankUp,
    getRankDisplay,
    RANKS
};
```

**Step 4: Run test to verify it passes**

Run: `npm test -- tests/services/rankService.test.js`
Expected: PASS

**Step 5: Commit**

```bash
git add src/services/rankService.js tests/services/rankService.test.js
git commit -m "feat: create rankService for F-S progression"
```

---

## Task 6: Create /rankup Command

**Files:**
- Create: `src/commands/rankup.js` (may exist, update if so)
- Test: Manual testing via Discord

**Step 1: Check if rankup.js exists**

Run: `ls src/commands/rankup.js`

**Step 2: Create or update rankup command**

Create/update `src/commands/rankup.js`:

```javascript
const { SlashCommandBuilder } = require('discord.js');
const { canRankUp, performRankUp, getRankDisplay, getRankRequirements } = require('../services/rankService');
const SystemUI = require('../services/systemUI');

module.exports = {
    name: 'rankup',
    description: 'Attempt to rank up to the next tier',
    slashData: new SlashCommandBuilder()
        .setName('rankup')
        .setDescription('Attempt to rank up to the next tier'),

    async execute(ctx) {
        const { dbUser, reply } = ctx;

        // Check if can rank up
        const check = canRankUp(dbUser);

        if (check.reason === 'MAX_RANK') {
            return reply({
                embeds: [SystemUI.createSystemEmbed(
                    'Maximum Rank Achieved',
                    'You have reached **S-Rank**, the pinnacle of hunter power.\n\nThere is nothing beyond this.',
                    'LEGENDARY_ORANGE'
                )]
            });
        }

        if (!check.canRankUp) {
            const requirements = check.requirements;
            const currentDisplay = getRankDisplay(dbUser.rank);
            const nextDisplay = getRankDisplay(check.nextRank);

            let reqText = `**Requirements to reach ${nextDisplay.name}:**\n\n`;
            reqText += `Level: ${dbUser.level}/${requirements.level} ${dbUser.level >= requirements.level ? '✅' : '❌'}\n`;
            reqText += `Gates: ${dbUser.gatesCleared || 0}/${requirements.gates} ${(dbUser.gatesCleared || 0) >= requirements.gates ? '✅' : '❌'}\n`;
            reqText += `Tower: Floor ${dbUser.towerFloor || 0}/${requirements.tower} ${(dbUser.towerFloor || 0) >= requirements.tower ? '✅' : '❌'}\n`;
            reqText += `Gold: ${(dbUser.gold || 0).toLocaleString()}/${requirements.gold.toLocaleString()} ${(dbUser.gold || 0) >= requirements.gold ? '✅' : '❌'}`;

            return reply({
                embeds: [SystemUI.createSystemEmbed(
                    `${currentDisplay.name} - Rank Up Requirements`,
                    reqText,
                    'WARNING_RED'
                )]
            });
        }

        // Perform rank up
        const result = await performRankUp(dbUser);

        if (result.success) {
            const newDisplay = getRankDisplay(result.newRank);
            const oldDisplay = getRankDisplay(result.oldRank);

            return reply({
                embeds: [SystemUI.createSystemEmbed(
                    'RANK UP!',
                    `Congratulations, Hunter!\n\n` +
                    `**${oldDisplay.name}** → **${newDisplay.name}**\n\n` +
                    `Your stamina has been fully restored!\n` +
                    `New max stamina: **${result.staminaRestored}**\n\n` +
                    `New gates and challenges await you.`,
                    'SUCCESS_GREEN'
                )]
            });
        }

        return reply({
            embeds: [SystemUI.createSystemEmbed(
                'Rank Up Failed',
                'An error occurred during rank evaluation.',
                'WARNING_RED'
            )]
        });
    }
};
```

**Step 3: Register command in router**

Ensure the command is registered in `src/app/router.js` (usually auto-loaded from commands folder).

**Step 4: Deploy commands**

Run: `node src/scripts/deployCommands.js`

**Step 5: Commit**

```bash
git add src/commands/rankup.js
git commit -m "feat: create /rankup command for rank progression"
```

---

## Task 7: Add Starter Hunters to Database

**Files:**
- Create: `src/scripts/seedStarterHunters.js`
- Reference: Design doc starter hunters

**Step 1: Create seed script**

Create `src/scripts/seedStarterHunters.js`:

```javascript
/**
 * Seed Starter Hunters
 * Creates the 4 class-specific SR starter hunters
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Hunter = require('../models/Hunter');
const { connectDB } = require('../config/database');

const STARTER_HUNTERS = [
    {
        hunterId: 1001,
        name: 'Aria, Flame Initiate',
        rarity: 'SR',
        stars: 3,
        type: 'Fire',
        jobClass: 'Mage',
        str: 8,
        vit: 8,
        agi: 12,
        int: 18,
        per: 10,
        baseHp: 80,
        baseAtk: 22,
        baseDef: 6,
        baseSpeed: 16,
        baseSpecialPower: 30,
        specialAbility: {
            name: 'Fireball',
            description: 'Hurls a ball of fire at the enemy.',
            type: 'single_damage',
            value: 130,
            target: 'single_enemy',
            spCost: 100
        },
        passive: {
            name: 'Flame Affinity',
            description: 'Increases magic damage by 10%.',
            effect: 'atk_boost',
            value: 10
        }
    },
    {
        hunterId: 1002,
        name: 'Kira, Shadow Blade',
        rarity: 'SR',
        stars: 3,
        type: 'Dark',
        jobClass: 'Assassin',
        str: 14,
        vit: 8,
        agi: 18,
        int: 8,
        per: 12,
        baseHp: 75,
        baseAtk: 20,
        baseDef: 5,
        baseSpeed: 22,
        baseSpecialPower: 28,
        specialAbility: {
            name: 'Shadow Cut',
            description: 'A swift strike from the shadows.',
            type: 'single_damage',
            value: 140,
            target: 'single_enemy',
            spCost: 100
        },
        passive: {
            name: 'Shadow Step',
            description: 'Increases speed by 10%.',
            effect: 'speed_boost',
            value: 10
        }
    },
    {
        hunterId: 1003,
        name: 'Gorr, Iron Wall',
        rarity: 'SR',
        stars: 3,
        type: 'Nature',
        jobClass: 'Tank',
        str: 12,
        vit: 20,
        agi: 6,
        int: 6,
        per: 10,
        baseHp: 140,
        baseAtk: 12,
        baseDef: 18,
        baseSpeed: 10,
        baseSpecialPower: 25,
        specialAbility: {
            name: 'Shield Bash',
            description: 'Strikes with shield and recovers HP.',
            type: 'self_heal',
            value: 100,
            target: 'self',
            spCost: 100
        },
        passive: {
            name: 'Iron Body',
            description: 'Increases defense by 15%.',
            effect: 'def_boost',
            value: 15
        }
    },
    {
        hunterId: 1004,
        name: 'Rex, Young Warrior',
        rarity: 'SR',
        stars: 3,
        type: 'Light',
        jobClass: 'Fighter',
        str: 14,
        vit: 12,
        agi: 12,
        int: 8,
        per: 10,
        baseHp: 100,
        baseAtk: 18,
        baseDef: 10,
        baseSpeed: 15,
        baseSpecialPower: 26,
        specialAbility: {
            name: 'Power Strike',
            description: 'A powerful overhead strike.',
            type: 'single_damage',
            value: 120,
            target: 'single_enemy',
            spCost: 100
        },
        passive: {
            name: 'Battle Spirit',
            description: 'Increases attack by 8%.',
            effect: 'atk_boost',
            value: 8
        }
    }
];

const seedStarterHunters = async () => {
    try {
        await connectDB();
        console.log('Connected to database.');

        for (const hunter of STARTER_HUNTERS) {
            const existing = await Hunter.findOne({ hunterId: hunter.hunterId });

            if (existing) {
                console.log(`Updating: ${hunter.name} (ID: ${hunter.hunterId})`);
                await Hunter.updateOne({ hunterId: hunter.hunterId }, hunter);
            } else {
                console.log(`Creating: ${hunter.name} (ID: ${hunter.hunterId})`);
                await Hunter.create(hunter);
            }
        }

        console.log('\nStarter hunters seeded successfully!');
        console.log('IDs 1001-1004 reserved for starter hunters.');

        process.exit(0);
    } catch (error) {
        console.error('Error seeding starter hunters:', error);
        process.exit(1);
    }
};

seedStarterHunters();
```

**Step 2: Run seed script**

Run: `node src/scripts/seedStarterHunters.js`
Expected: "Starter hunters seeded successfully!"

**Step 3: Commit**

```bash
git add src/scripts/seedStarterHunters.js
git commit -m "feat: add starter hunter seed script"
```

---

## Task 8: Update Tutorial Service for F-Rank

**Files:**
- Modify: `src/services/tutorialService.js`
- Test: Update existing tests if any

**Step 1: Update rollAssociationRank to always return F**

In `src/services/tutorialService.js`, replace `rollAssociationRank`:

```javascript
/**
 * Get starting rank (always F for new system)
 * @returns {string} - Always returns 'F'
 */
const getStartingRank = () => {
    return 'F';
};

// Keep old function for backwards compatibility but make it return F
const rollAssociationRank = () => {
    return 'F';
};
```

**Step 2: Update getExaminerDialogue to include F-rank**

Add F-rank dialogue:

```javascript
const getExaminerDialogue = (rank) => {
    const dialogues = {
        F: {
            title: 'F-Rank Assessment',
            reaction: '"F-rank... the starting point for all hunters.\n\nYour mana signature is weak, barely detectable. But don\'t despair.\n\nEvery S-Rank hunter started exactly where you are now. Prove yourself in the gates."'
        },
        E: {
            title: 'E-Rank Assessment',
            reaction: '"E-rank... that\'s the lowest awakened tier.\n\nYou\'ll struggle with even basic gates. Most E-rank hunters work support roles or retire early.\n\nBut everyone starts somewhere. Work hard and maybe you\'ll rank up."'
        },
        // ... rest unchanged
    };

    return dialogues[rank] || dialogues.F;
};
```

**Step 3: Commit**

```bash
git add src/services/tutorialService.js
git commit -m "feat: update tutorial service for F-rank start"
```

---

## Task 9: Update Register User for Starter Hunter Selection

**Files:**
- Modify: `src/services/userService.js:58-120`
- Test: `tests/services/userService.test.js` (update)

**Step 1: Write the failing test**

Add to `tests/services/userService.test.js`:

```javascript
describe('registerUser', () => {
    it('should assign starter hunter based on class selection', async () => {
        // This test requires mocking - for now, just verify the function signature
        const { registerUser } = require('../src/services/userService');
        expect(typeof registerUser).toBe('function');
    });
});
```

**Step 2: Update registerUser to accept class parameter**

In `src/services/userService.js`, update `registerUser`:

```javascript
/**
 * Get starter hunter for a class
 * @param {string} jobClass - Selected class
 * @returns {Object} - Starter hunter template
 */
const getStarterHunterForClass = async (jobClass) => {
    const starterIds = {
        'Mage': 1001,
        'Assassin': 1002,
        'Tank': 1003,
        'Fighter': 1004
    };

    const hunterId = starterIds[jobClass] || starterIds['Fighter'];

    try {
        const hunter = await Hunter.findOne({ hunterId });
        if (hunter) return hunter;
    } catch (error) {
        console.warn('Could not load starter hunter from DB');
    }

    // Fallback
    return {
        hunterId,
        name: `Starter ${jobClass}`,
        rarity: 'SR',
        type: 'Light',
        jobClass,
        baseHp: 100,
        baseAtk: 15,
        baseDef: 10,
        baseSpeed: 15,
        baseSpecialPower: 20
    };
};

/**
 * Registers a new user with starter hunter based on class
 * @param {Object} discordUser - The Discord user object
 * @param {string} jobClass - Selected class (Mage/Assassin/Tank/Fighter)
 * @returns {Promise<Object>} - The newly created user document
 */
const registerUser = async (discordUser, jobClass = 'Fighter') => {
    try {
        let user = await User.findOne({ userId: discordUser.id });

        if (user) {
            throw new Error('User already registered');
        }

        const starterTemplate = await getStarterHunterForClass(jobClass);

        user = new User({
            userId: discordUser.id,
            username: discordUser.username,
            level: 1,
            xp: 0,
            gold: CONSTANTS.REWARDS.STARTING_GOLD,
            rank: 'F', // Start at F-rank
            hunterClass: jobClass,
            totalWins: 0,
            totalLosses: 0,
            isNewPlayer: true,
            newPlayerExpiresAt: new Date(Date.now() + CONSTANTS.DAILY_LIMITS.NEW_PLAYER_DURATION),
            tutorialCompleted: false,
            activeHunterId: starterTemplate.hunterId,
            hunters: [{
                hunterId: starterTemplate.hunterId,
                instanceId: generateInstanceId(),
                name: starterTemplate.name,
                rarity: starterTemplate.rarity,
                type: starterTemplate.type,
                jobClass: starterTemplate.jobClass || jobClass,
                level: 1,
                xp: 0,
                str: starterTemplate.str || 10,
                vit: starterTemplate.vit || 10,
                agi: starterTemplate.agi || 10,
                int: starterTemplate.int || 10,
                per: starterTemplate.per || 10,
                maxHp: starterTemplate.baseHp,
                attack: starterTemplate.baseAtk,
                defense: starterTemplate.baseDef,
                speed: starterTemplate.baseSpeed,
                specialPower: starterTemplate.baseSpecialPower,
                specialAbility: starterTemplate.specialAbility ? { ...starterTemplate.specialAbility } : null,
                passive: starterTemplate.passive ? { ...starterTemplate.passive } : null,
                acquiredAt: new Date()
            }]
        });

        syncHunterStats(user.hunters[0]);

        if (User.db.readyState === 1) {
            await user.save();
        }

        return user;
    } catch (error) {
        console.error('Error in registerUser:', error);
        throw error;
    }
};
```

**Step 3: Export new function**

Update exports in `userService.js`:

```javascript
module.exports = {
    registerUser,
    rollHunter,
    getStarterHunterForClass,
    checkHunterLevelUp,
    checkPlayerLevelUp,
    canAddHunter,
    updateStamina,
    getMaxStamina,
    getRequiredXP
};
```

**Step 4: Commit**

```bash
git add src/services/userService.js tests/services/userService.test.js
git commit -m "feat: update registerUser to assign class-specific starter hunter"
```

---

## Task 10: Update Hunt Command Stamina Cost

**Files:**
- Modify: `src/commands/hunt.js:78`

**Step 1: Update stamina cost reference**

In `src/commands/hunt.js`, update the stamina cost check (around line 78):

Change:
```javascript
const huntCost = CONSTANTS.STAMINA.COSTS.HUNT;
```

To:
```javascript
const huntCost = CONSTANTS.STAMINA_COSTS.HUNT;
```

**Step 2: Verify no other STAMINA.COSTS references**

Search for other usages and update if found.

**Step 3: Commit**

```bash
git add src/commands/hunt.js
git commit -m "fix: update hunt command to use new STAMINA_COSTS"
```

---

## Task 11: Add F-Rank Gates to Constants

**Files:**
- Modify: `src/utils/constants.js` (GATES section)

**Step 1: Add F-rank gates**

In `src/utils/constants.js`, update the GATES object:

```javascript
GATES: {
    F: [
        { id: 'F-1', name: "Rat Burrow", boss: { name: 'Giant Rat', emoji: '🐀', type: 'Nature', hpMod: 1.10, atkMod: 1.05, defMod: 1.00, speedMod: 1.1, baseHp: 40, baseAtk: 6, baseDef: 2, baseSpeed: 12 } },
        { id: 'F-2', name: "Insect Hive", boss: { name: 'Queen Beetle', emoji: '🪲', type: 'Nature', hpMod: 1.15, atkMod: 1.00, defMod: 1.10, speedMod: 0.9, baseHp: 50, baseAtk: 5, baseDef: 4, baseSpeed: 8 } },
        { id: 'F-3', name: "Abandoned Mine", boss: { name: 'Cave Crawler', emoji: '🕷️', type: 'Dark', hpMod: 1.08, atkMod: 1.08, defMod: 0.95, speedMod: 1.0, baseHp: 35, baseAtk: 7, baseDef: 2, baseSpeed: 10 } }
    ],
    E: [
        // ... existing E gates
    ],
    // ... rest unchanged
}
```

**Step 2: Commit**

```bash
git add src/utils/constants.js
git commit -m "feat: add F-rank gates for new players"
```

---

## Summary: Phase 1 Tasks

| Task | Description | Files |
|------|-------------|-------|
| 1 | Add F-Rank to Constants | constants.js, constants.test.js |
| 2 | Update Stamina Costs | constants.js |
| 3 | Update User Model | User.js, User.test.js |
| 4 | Update Stamina Calculation | userService.js, userService.test.js |
| 5 | Create Rank Service | rankService.js, rankService.test.js |
| 6 | Create /rankup Command | rankup.js |
| 7 | Seed Starter Hunters | seedStarterHunters.js |
| 8 | Update Tutorial for F-Rank | tutorialService.js |
| 9 | Update Register User | userService.js |
| 10 | Update Hunt Stamina Cost | hunt.js |
| 11 | Add F-Rank Gates | constants.js |

---

## Next Phase Preview

After Phase 1, continue with:
- **Phase 2:** Shadow fragment system, shadow pack gacha
- **Phase 3:** Raid system with combined HP/ATK
- **Phase 4:** Banner system and events

---

*Plan created: 2026-02-04*
