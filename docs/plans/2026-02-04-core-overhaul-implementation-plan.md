# Core Overhaul Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement the Phase 1 core overhaul: F-rank start, rank progression, rank-based stamina, simplified signature skill evolution, and updated onboarding flow with class-based starter hunters.

**Architecture:** Update constants/models/services to add F-rank progression and stamina scaling, introduce a rank service and /rankup command, revise tutorial/onboarding to always start at F with class-specific SR starter hunters, and simplify combat skills to a single evolving signature skill by level tier.

**Tech Stack:** Node.js, Discord.js v14, MongoDB/Mongoose, Jest

---

### Task 1: Add F-rank progression constants

**Files:**
- Modify: src/utils/constants.js
- Test: 	ests/constants.test.js

**Step 1: Write the failing test**

Create 	ests/constants.test.js:

`javascript
const CONSTANTS = require('../src/utils/constants');

describe('CONSTANTS.RANKS', () => {
  it('includes F as the first rank', () => {
    expect(CONSTANTS.RANKS[0]).toBe('F');
    expect(CONSTANTS.RANKS).toEqual(['F', 'E', 'D', 'C', 'B', 'A', 'S']);
  });
});

describe('CONSTANTS.STAMINA_BASE', () => {
  it('has base stamina for all ranks including F', () => {
    expect(CONSTANTS.STAMINA_BASE.F).toBe(50);
    expect(CONSTANTS.STAMINA_BASE.E).toBe(60);
    expect(CONSTANTS.STAMINA_BASE.S).toBe(150);
  });
});

describe('CONSTANTS.RANK_REQUIREMENTS', () => {
  it('defines F to E requirements', () => {
    expect(CONSTANTS.RANK_REQUIREMENTS.F).toEqual({
      level: 5,
      gates: 5,
      tower: 5,
      gold: 1000
    });
  });
});
`

**Step 2: Run test to verify it fails**

Run: 
pm test -- tests/constants.test.js
Expected: FAIL with missing properties

**Step 3: Update constants**

Add or update in src/utils/constants.js near other progression constants:

`javascript
RANKS: ['F', 'E', 'D', 'C', 'B', 'A', 'S'],

STAMINA_BASE: {
  F: 50,
  E: 60,
  D: 75,
  C: 90,
  B: 110,
  A: 130,
  S: 150
},

RANK_REQUIREMENTS: {
  F: { level: 5, gates: 5, tower: 5, gold: 1000 },
  E: { level: 12, gates: 20, tower: 15, gold: 10000 },
  D: { level: 20, gates: 50, tower: 30, gold: 30000 },
  C: { level: 35, gates: 100, tower: 50, gold: 75000 },
  B: { level: 50, gates: 200, tower: 75, gold: 200000 },
  A: { level: 70, gates: 500, tower: 100, gold: 500000 }
},

RANK_MODIFIERS: {
  F: 1.0,
  E: 1.1,
  D: 1.2,
  C: 1.35,
  B: 1.5,
  A: 1.7,
  S: 2.0
},
`

**Step 4: Run test to verify it passes**

Run: 
pm test -- tests/constants.test.js
Expected: PASS

**Step 5: Commit**

`ash
git add src/utils/constants.js tests/constants.test.js
git commit -m  feat: add F-rank progression constants
`

---

### Task 2: Update stamina activity costs

**Files:**
- Modify: src/utils/constants.js
- Test: 	ests/constants.test.js

**Step 1: Write the failing test**

Append to 	ests/constants.test.js:

`javascript
describe('CONSTANTS.STAMINA_COSTS', () => {
  it('uses new activity costs', () => {
    expect(CONSTANTS.STAMINA_COSTS.HUNT).toBe(5);
    expect(CONSTANTS.STAMINA_COSTS.GATE_F).toBe(10);
    expect(CONSTANTS.STAMINA_COSTS.GATE_E).toBe(15);
    expect(CONSTANTS.STAMINA_COSTS.GATE_S).toBe(100);
    expect(CONSTANTS.STAMINA_COSTS.TOWER).toBe(3);
  });
});
`

**Step 2: Run test to verify it fails**

Run: 
pm test -- tests/constants.test.js
Expected: FAIL

**Step 3: Update constants**

Replace existing stamina costs with:

`javascript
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
`

**Step 4: Run test to verify it passes**

Run: 
pm test -- tests/constants.test.js
Expected: PASS

**Step 5: Commit**

`ash
git add src/utils/constants.js tests/constants.test.js
git commit -m feat: update stamina activity costs
`

---

### Task 3: Add F-rank gates

**Files:**
- Modify: src/utils/constants.js
- Test: 	ests/constants.gates.test.js

**Step 1: Write the failing test**

Create 	ests/constants.gates.test.js:

`javascript
const CONSTANTS = require('../src/utils/constants');

describe('CONSTANTS.GATES', () => {
  it('defines F-rank gates', () => {
    expect(CONSTANTS.GATES.F).toBeDefined();
    expect(CONSTANTS.GATES.F.length).toBeGreaterThan(0);
    expect(CONSTANTS.GATES.F[0].id.startsWith('F-')).toBe(true);
  });
});
`

**Step 2: Run test to verify it fails**

Run: 
pm test -- tests/constants.gates.test.js
Expected: FAIL

**Step 3: Add F-rank gate entries**

Update src/utils/constants.js GATES section:

`javascript
GATES: {
  F: [
    { id: 'F-1', name: 'Rat Burrow', boss: { name: 'Giant Rat', emoji: 'RAT', type: 'Nature', hpMod: 1.10, atkMod: 1.05, defMod: 1.00, speedMod: 1.1, baseHp: 40, baseAtk: 6, baseDef: 2, baseSpeed: 12 } },
    { id: 'F-2', name: 'Insect Hive', boss: { name: 'Queen Beetle', emoji: 'BEETLE', type: 'Nature', hpMod: 1.15, atkMod: 1.00, defMod: 1.10, speedMod: 0.9, baseHp: 50, baseAtk: 5, baseDef: 4, baseSpeed: 8 } },
    { id: 'F-3', name: 'Abandoned Mine', boss: { name: 'Cave Crawler', emoji: 'CRAWLER', type: 'Dark', hpMod: 1.08, atkMod: 1.08, defMod: 0.95, speedMod: 1.0, baseHp: 35, baseAtk: 7, baseDef: 2, baseSpeed: 10 } }
  ],
  E: [
    // existing entries
  ]
}
`

**Step 4: Run test to verify it passes**

Run: 
pm test -- tests/constants.gates.test.js
Expected: PASS

**Step 5: Commit**

`ash
git add src/utils/constants.js tests/constants.gates.test.js
git commit -m feat: add F-rank gates
`

---

### Task 4: Ensure user defaults support F-rank start

**Files:**
- Modify: src/models/User.js
- Test: 	ests/models/User.test.js

**Step 1: Write the failing test**

Create 	ests/models/User.test.js:

`javascript
const User = require('../src/models/User');

describe('User schema defaults', () => {
  it('defaults rank to F', () => {
    expect(User.schema.obj.rank.default).toBe('F');
    expect(User.schema.obj.rank.enum).toContain('F');
  });

  it('defaults shadowFragments to 0', () => {
    expect(User.schema.obj.shadowFragments.default).toBe(0);
  });
});
`

**Step 2: Run test to verify it fails**

Run: 
pm test -- tests/models/User.test.js
Expected: FAIL if defaults are missing; if already present, note as PASS and continue

**Step 3: Update User model defaults**

In src/models/User.js ensure:

`javascript
rank: { type: String, enum: ['F', 'E', 'D', 'C', 'B', 'A', 'S'], default: 'F' },
shadowFragments: { type: Number, default: 0 },
`

**Step 4: Run test to verify it passes**

Run: 
pm test -- tests/models/User.test.js
Expected: PASS

**Step 5: Commit**

`ash
git add src/models/User.js tests/models/User.test.js
git commit -m test: lock in F-rank defaults
`

---

### Task 5: Make stamina scaling rank-based

**Files:**
- Modify: src/services/userService.js
- Test: 	ests/services/userService.test.js

**Step 1: Write the failing test**

Create 	ests/services/userService.test.js:

`javascript
const { getMaxStamina, updateStamina } = require('../src/services/userService');

describe('getMaxStamina', () => {
  it('uses rank base + level scaling', () => {
    expect(getMaxStamina(1, 'F')).toBe(55);
    expect(getMaxStamina(10, 'E')).toBe(110);
    expect(getMaxStamina(30, 'S')).toBe(300);
  });

  it('defaults to F when rank missing', () => {
    expect(getMaxStamina(1)).toBe(55);
  });
});

describe('updateStamina', () => {
  it('uses rank-based max stamina', () => {
    const user = { level: 5, rank: 'E', stamina: 50, lastStaminaUpdate: new Date() };
    const result = updateStamina(user);
    expect(result.max).toBe(85);
  });
});
`

**Step 2: Run test to verify it fails**

Run: 
pm test -- tests/services/userService.test.js
Expected: FAIL (signature mismatch)

**Step 3: Update getMaxStamina and updateStamina**

In src/services/userService.js:

`javascript
const getMaxStamina = (level, rank = 'F') => {
  const base = CONSTANTS.STAMINA_BASE[rank] || CONSTANTS.STAMINA_BASE.F;
  return base + (level * CONSTANTS.STAMINA.PER_LEVEL);
};
`

Update updateStamina to use rank:

`javascript
const maxStamina = getMaxStamina(dbUser.level, dbUser.rank || 'F');
`

**Step 4: Run test to verify it passes**

Run: 
pm test -- tests/services/userService.test.js
Expected: PASS

**Step 5: Commit**

`ash
git add src/services/userService.js tests/services/userService.test.js
git commit -m feat: scale stamina by rank
`

---

### Task 6: Add rank service

**Files:**
- Create: src/services/rankService.js
- Test: 	ests/services/rankService.test.js

**Step 1: Write the failing test**

Create 	ests/services/rankService.test.js:

`javascript
const { getNextRank, getRankRequirements, canRankUp } = require('../src/services/rankService');

describe('rankService', () => {
  it('returns next rank', () => {
    expect(getNextRank('F')).toBe('E');
    expect(getNextRank('A')).toBe('S');
    expect(getNextRank('S')).toBeNull();
  });

  it('returns requirements', () => {
    expect(getRankRequirements('F')).toEqual({ level: 5, gates: 5, tower: 5, gold: 1000 });
  });

  it('checks requirements', () => {
    const user = { rank: 'F', level: 10, gatesCleared: 10, towerFloor: 10, gold: 5000 };
    const result = canRankUp(user);
    expect(result.canRankUp).toBe(true);
  });
});
`

**Step 2: Run test to verify it fails**

Run: 
pm test -- tests/services/rankService.test.js
Expected: FAIL (module not found)

**Step 3: Implement rank service**

Create src/services/rankService.js:

`javascript
const CONSTANTS = require('../utils/constants');

const RANKS = CONSTANTS.RANKS;

const getNextRank = (rank) => {
  const idx = RANKS.indexOf(rank);
  if (idx === -1 || idx >= RANKS.length - 1) return null;
  return RANKS[idx + 1];
};

const getRankRequirements = (rank) => {
  return CONSTANTS.RANK_REQUIREMENTS[rank] || null;
};

const canRankUp = (user) => {
  const nextRank = getNextRank(user.rank);
  if (!nextRank) return { canRankUp: false, reason: 'MAX_RANK', missing: [] };
  const req = getRankRequirements(user.rank);
  if (!req) return { canRankUp: false, reason: 'NO_REQUIREMENTS', missing: [] };

  const missing = [];
  if (user.level < req.level) missing.push('level');
  if ((user.gatesCleared || 0) < req.gates) missing.push('gates');
  if ((user.towerFloor || 0) < req.tower) missing.push('tower');
  if ((user.gold || 0) < req.gold) missing.push('gold');

  return { canRankUp: missing.length === 0, missing, requirements: req, nextRank };
};

const performRankUp = async (dbUser) => {
  const check = canRankUp(dbUser);
  if (!check.canRankUp) return { success: false, error: check.reason || 'REQUIREMENTS_NOT_MET', missing: check.missing };

  dbUser.gold -= check.requirements.gold;
  const oldRank = dbUser.rank;
  dbUser.rank = check.nextRank;

  const { getMaxStamina } = require('./userService');
  const newMax = getMaxStamina(dbUser.level, dbUser.rank);
  dbUser.stamina = newMax;
  dbUser.lastStaminaUpdate = new Date();

  await dbUser.save();
  return { success: true, oldRank, newRank: dbUser.rank, staminaRestored: newMax };
};

module.exports = { getNextRank, getRankRequirements, canRankUp, performRankUp, RANKS };
`

**Step 4: Run test to verify it passes**

Run: 
pm test -- tests/services/rankService.test.js
Expected: PASS

**Step 5: Commit**

`ash
git add src/services/rankService.js tests/services/rankService.test.js
git commit -m feat: add rank service
`

---

### Task 7: Create /rankup command

**Files:**
- Create: src/commands/rankup.js
- Modify: src/app/router.js (if explicit registration is needed)

**Step 1: Create the command**

Create src/commands/rankup.js:

`javascript
const { SlashCommandBuilder } = require('discord.js');
const { canRankUp, performRankUp, getRankRequirements } = require('../services/rankService');
const SystemUI = require('../services/systemUI');

module.exports = {
  name: 'rankup',
  description: 'Attempt to rank up to the next tier',
  slashData: new SlashCommandBuilder()
    .setName('rankup')
    .setDescription('Attempt to rank up to the next tier'),

  async execute(ctx) {
    const { dbUser, reply } = ctx;
    const check = canRankUp(dbUser);

    if (check.reason === 'MAX_RANK') {
      return reply({
        embeds: [SystemUI.createSystemEmbed('Maximum Rank Achieved', 'You are already S-rank.', 'LEGENDARY_ORANGE')]
      });
    }

    if (!check.canRankUp) {
      const req = check.requirements || getRankRequirements(dbUser.rank);
      const text = Requirements for next rank:\nLevel: /\nGates: /\nTower: /\nGold: /;
      return reply({
        embeds: [SystemUI.createSystemEmbed('Rank Up Requirements', text, 'WARNING_RED')]
      });
    }

    const result = await performRankUp(dbUser);
    if (result.success) {
      return reply({
        embeds: [SystemUI.createSystemEmbed('RANK UP!', New rank: \nStamina restored: , 'SUCCESS_GREEN')]
      });
    }

    return reply({
      embeds: [SystemUI.createSystemEmbed('Rank Up Failed', 'An error occurred.', 'WARNING_RED')]
    });
  }
};
`

**Step 2: Register command**

If src/app/router.js requires explicit registration, add ankup to the command loader.

**Step 3: Manual verification**

Run: 
ode src/scripts/deployCommands.js
Expected: Command list includes ankup

**Step 4: Commit**

`ash
git add src/commands/rankup.js src/app/router.js
git commit -m feat: add /rankup command
`

---

### Task 8: Add class-based SR starter hunters

**Files:**
- Create: src/scripts/seedStarterHunters.js
- Test: manual script run

**Step 1: Create seed script**

Create src/scripts/seedStarterHunters.js with the SR starter hunter entries for Mage/Assassin/Tank/Fighter (IDs 1001-1004) as specified in the design.

**Step 2: Run seed script**

Run: 
ode src/scripts/seedStarterHunters.js
Expected: Starter hunters seeded successfully!

**Step 3: Commit**

`ash
git add src/scripts/seedStarterHunters.js
git commit -m feat: add SR starter hunter seed script
`

---

### Task 9: Register user with class-based starter hunter

**Files:**
- Modify: src/services/userService.js
- Test: 	ests/services/userService.test.js

**Step 1: Write the failing test**

Append to 	ests/services/userService.test.js:

`javascript
describe('registerUser', () => {
  it('accepts class selection', async () => {
    const { registerUser } = require('../src/services/userService');
    expect(typeof registerUser).toBe('function');
  });
});
`

**Step 2: Update registerUser signature**

In src/services/userService.js:

`javascript
const getStarterHunterForClass = async (jobClass) => {
  const starterIds = { Mage: 1001, Assassin: 1002, Tank: 1003, Fighter: 1004 };
  const hunterId = starterIds[jobClass] || starterIds.Fighter;
  const hunter = await Hunter.findOne({ hunterId });
  return hunter;
};

const registerUser = async (discordUser, jobClass = 'Fighter') => {
  // use getStarterHunterForClass(jobClass)
  // set user.rank = 'F'
  // set user.hunterClass = jobClass
};
`

Populate hunters[0] using the template stats and include specialAbility and passive if present.

**Step 3: Update exports**

Ensure getStarterHunterForClass is exported from userService.js.

**Step 4: Run test to verify it passes**

Run: 
pm test -- tests/services/userService.test.js
Expected: PASS

**Step 5: Commit**

`ash
git add src/services/userService.js tests/services/userService.test.js
git commit -m feat: register users with class-based starter hunter
`

---

### Task 10: Update tutorial to always start at F-rank

**Files:**
- Modify: src/services/tutorialService.js
- Modify: src/commands/tutorial.js
- Modify: src/utils/embedBuilder.js

**Step 1: Update rank roll to always F**

In src/services/tutorialService.js:

`javascript
const rollAssociationRank = () => 'F';

const getExaminerDialogue = (rank) => {
  const dialogues = {
    F: { title: 'F-Rank Assessment', reaction: 'F-rank... the starting point for all hunters.' },
    // keep existing E-S entries
  };
  return dialogues[rank] || dialogues.F;
};
`

**Step 2: Update class selection to use F-rank and starter from DB**

In src/commands/tutorial.js handleClassSelect:

- Set ank = 'F'
- Load starter template via getStarterHunterForClass (from userService)
- Use that template for hunter stats
- Store user.rank = 'F' and user.hunterClass = className

**Step 3: Update onboarding copy**

In src/utils/embedBuilder.js, update:
- createExaminerReactionEmbed to handle F-rank color
- createLicenseRevealEmbed to match starter pack amounts (gold/keys/potion) from constants
- Any text that says E-rank should be updated to F-rank

**Step 4: Manual verification**

Run bot, execute /start, select class, ensure:
- Rank is F
- Starter hunter matches class
- License embed reflects correct starter pack

**Step 5: Commit**

`ash
git add src/services/tutorialService.js src/commands/tutorial.js src/utils/embedBuilder.js
git commit -m feat: update tutorial for F-rank start
`

---

### Task 11: Simplify signature skill to evolution tiers

**Files:**
- Modify: src/data/signatureSkills.json
- Modify: src/services/skillService.js
- Modify: src/services/battleService.js
- Modify: src/services/systemUI.js
- Modify: src/models/User.js

**Step 1: Add evolution grouping to skill data**

In src/data/signatureSkills.json, add fields to each skill:

`json
{
  skillId: 4,
  name: Fireball,
  jobClass: [Mage],
  evolutionGroup: mage_starter,
  evolutionTier: 1
}
`

Use evolutionTier 1 for level 1-14, 2 for 15-29, 3 for 30+.

**Step 2: Add helper to select evolved skill**

In src/services/skillService.js:

`javascript
const getEvolutionTierForLevel = (level) => {
  if (level >= 30) return 3;
  if (level >= 15) return 2;
  return 1;
};

const getSignatureSkillForHunter = (hunter) => {
  if (!hunter) return null;
  if (SIGNATURE_SKILLS.length === 0) loadSkills();

  const tier = getEvolutionTierForLevel(hunter.level || 1);
  const group = ${(hunter.jobClass || 'Fighter').toLowerCase()}_starter;

  return SIGNATURE_SKILLS.find(s => s.evolutionGroup === group && s.evolutionTier === tier) || null;
};
`

Export getSignatureSkillForHunter.

**Step 3: Use signature skill in battle flow**

In src/services/battleService.js, replace equipped-skill logic to call getSignatureSkillForHunter when mana reaches 100, and remove dependency on equippedSkillSlot.

Example replacement in 	riggerEquippedSkill:

`javascript
const { getSignatureSkillForHunter, canUseEquippedSkill } = require('./skillService');

const skill = getSignatureSkillForHunter(originalSource);
if (!skill) return null;
`

Then apply skill damage using existing calculateSkillDamage and ormatSkillLog.

**Step 4: Update UI display**

In src/services/systemUI.js, update signature skill display to show evolved skill name based on hunter level.

**Step 5: Deprecate old skill slots**

In src/models/User.js, keep skills data but stop auto-unlocking: replace checkAndUnlockHunterSkills body with a no-op that returns alse, and update any callers accordingly.

**Step 6: Manual verification**

Run a hunt or training battle and confirm:
- At 100 mana, the signature skill triggers
- Skill name matches evolution tier for hunter level

**Step 7: Commit**

`ash
git add src/data/signatureSkills.json src/services/skillService.js src/services/battleService.js src/services/systemUI.js src/models/User.js
git commit -m feat: simplify signature skill to evolution tiers
`

---

### Task 12: Update hunt stamina reference

**Files:**
- Modify: src/commands/hunt.js

**Step 1: Update stamina cost reference**

Replace:

`javascript
const huntCost = CONSTANTS.STAMINA.COSTS.HUNT;
`

With:

`javascript
const huntCost = CONSTANTS.STAMINA_COSTS.HUNT;
`

**Step 2: Commit**

`ash
git add src/commands/hunt.js
git commit -m fix: use STAMINA_COSTS in hunt
`

---

## Execution Handoff

Plan complete and saved to docs/plans/2026-02-04-core-overhaul-implementation-plan.md. Two execution options:

1. Subagent-Driven (this session) - I dispatch fresh subagent per task, review between tasks, fast iteration
2. Parallel Session (separate) - Open new session with executing-plans, batch execution with checkpoints

Which approach?
