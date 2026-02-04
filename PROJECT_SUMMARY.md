# Solo Leveling Discord RPG Bot - Project Summary

## Overview
A Discord RPG bot inspired by the "Solo Leveling" manhwa/anime. Players awaken as hunters, battle monsters, extract shadows from defeated bosses, and progress through ranks.

---

## Current MVP Features (Implemented)

### 🎮 Onboarding System
- **9-step story-driven tutorial** via `/start` command
- Class selection: **Mage**, **Assassin**, **Tank**, **Fighter**
- All players start at **E-Rank**
- Simulated training battle with HP bars and combat log
- Tutorial rewards: 100g starting gold, 1 gate key

### ⚔️ Combat System (`/hunt`)
- Turn-based battles with type effectiveness (Fire→Nature→Water→Fire, Light↔Dark)
- Speed determines attack order and dodge chance
- Special abilities with SP cost and proc rates
- **20 hunts** before 60-minute cooldown
- Rewards: Gold, XP, **40% chance for Gate Keys**
- Win/Loss tracking on user profile
- **Visual notifications** for key drops and level ups
- **Advanced Battle System**: Turn-based combat with classes, mana regeneration, status effects, and enrage mechanics.
- **Improved UI**: Dynamic HP/SP and Mana bars for both hunters and monsters.
- **Hunter Classes**:
    - **Mage**: +25 Mana on Attack
    - **Tank**: +40 Mana on Hit Taken
    - **Assassin**: +15 Mana on Dodge
    - **Fighter**: Balanced (+20 Atk / +30 Hit)

### 🚪 Gate System (`/gate`)  
- **Gate selection UI** with dropdown menu
- **5 E-Rank Gates:** Goblin's Lair, Slime Cavern, Spider Nest, Skeleton Crypt, Rat Warren
- **2 D-Rank Gates:** Imp's Domain, Fire Temple (locked for E-rank players)
- Rank-gated access (E-rank can only enter E-gates)
- Boss stats use **percentage modifiers** (110-120% of hunt monsters)
- **2x rewards** (XP and Gold) compared to hunts
- **Guaranteed 50 Essence Stones** per clear 💎
- Bosses are extractable for shadow army (Arise)
- No cooldown - limited by gate keys only

### 👻 Arise System (`/arise`)
- Unlocks at **Level 5**
- Extract shadows from defeated gate bosses
- 50% base success rate (first arise guaranteed)
- Shadows retain 70% of monster HP
- Shows "🔒 ARISE LOCKED" message if below Level 5

### 📊 Profile (`/profile`)
- **Redesigned layout** with cleaner UI
- Shows class, rank, level, and XP progress (with %)
- **Win Rate** calculation
- 3-column layout:
  - 💰 Resources (Gold, Gate Keys)
  - ⚔️ Combat Record (Wins, Losses, Win Rate)
  - 🏆 Achievements (Gates Cleared, Shadows)
- Hunter stats in footer

### 📆 Daily Quest System (`/daily`)
- **Task-based quest system** (inspired by Sung Jinwoo's Daily Quest)
- 3 tasks per quest:
  - 🎯 Complete 3 Hunts
  - ⚔️ Win 2 Battles
  - 🚪 Clear 1 Gate
- **24-hour timer** to complete all tasks
- **Auto-tracking** - progress updates as you play
- Quest expires after 24h if not completed
- **Rewards:** 150 Gold, 50 XP, 2 Gate Keys
- Claim button appears when all tasks complete

### 🏆 Leaderboard (`/leaderboard`)
- Global rankings

### 🎴 Hunter Gacha & Ascension (`/draw`, `/ascend`)
- **Summoning System:** Pull new hunters using **Essence Stones** (100 per single, 900 per multi)
- **Pity System:** Soft pity starts at 60, guaranteed SSR at 90 pulls
- **Rarities:** SSR (2%), Epic (13%), Rare (35%), Common (50%)
- **Ascension:** Consume duplicate hunters to increase star rating (up to 5⭐)
- **Stat Bonus:** Each star provides a **+5% bonus** to all base stats

### ☣️ Penalty Quest System
- Triggered if daily quest timer expires without completion
- **Penalty Zone:** 4-hour "Survival Quest" (aesthetic/planned mechanics)
- Prevents normal gameplay until "survival" is complete

### 🛠️ Developer Commands (`/dev`)
- `/dev gold <amount> [@user]` - Add gold
- `/dev keys <amount> [@user]` - Add gate keys  
- `/dev cooldown [@user]` - Reset cooldowns
- `/dev level <level> [@user]` - Set level
- `/dev reset [@user]` - Delete account

---

## Tech Stack
- **Runtime:** Node.js
- **Framework:** discord.js v14
- **Database:** MongoDB with Mongoose
- **Architecture:** Command-based with services layer

---

## Database Models

### User Model
```javascript
{
  userId, username,
  level, xp, gold,
  hunterClass: 'Mage'|'Assassin'|'Tank'|'Fighter',
  associationRank: 'E'|'D'|'C'|'B'|'A'|'S',
  totalWins, totalLosses, gateKeys, gatesCleared,
  huntsUsed, cooldownUntil,  // 20 hunts per cooldown
  hunters: [{...}],          // Active hunter from tutorial
  shadows: [{...}],          // Extracted shadows
  dailyQuest: {              // Daily quest system
    issuedAt, expiresAt, completedAt, claimed,
    tasks: [{ id, description, target, progress, completed }]
  },
  tutorialStep, tutorialCompleted
}
```

### Monster Model
```javascript
{
  mobId, name, type, emoji,
  baseHp, baseAtk, baseDef, baseSpeed,
  baseXpReward, baseGoldReward,
  specialAbility: { 
    name, description, type, 
    value, target, duration, spCost 
  },
  passive: { name, description, effect, value },
  minPlayerLevel, maxPlayerLevel
}
```

---

## Content

### Hunt Monsters (20 Total)

| Rank | Level Range | Examples |
|------|-------------|----------|
| E-Rank Easy | 1-3 | Tiny Rat, Weak Skeleton, Baby Spider, Cave Bat |
| E-Rank | 1-5 | Goblin, Slime, Wild Boar |
| D-Rank | 3-8 | Imp, Flame Sprite, Orc Scout, Poison Toad |
| C-Rank | 5-12 | Stone Elemental, Forest Troll, Lightning Wolf |
| B-Rank | 8-15 | Ice Wraith, Dark Knight, Phoenix Hatchling |
| A-Rank | 10-18 | Shadow Demon, Elder Lich |
| S-Rank | 15-20 | Ancient Drake |

### Gate Bosses

| Rank | Gate | Boss | Stats vs Hunt Monsters |
|------|------|------|------------------------|
| E-1 | Goblin's Lair | 👹 Goblin Chief | 120% HP, 110% ATK, 105% DEF |
| E-2 | Slime Cavern | 💧 King Slime | 115% HP, 105% ATK, 115% DEF |
| E-3 | Spider Nest | 🕷️ Brood Mother | 110% HP, 115% ATK, 100% DEF |
| E-4 | Skeleton Crypt | 💀 Bone Lord | 118% HP, 108% ATK, 110% DEF |
| E-5 | Rat Warren | 🐀 Rat King | 105% HP, 112% ATK, 95% DEF |
| D-1 | Imp's Domain | 😈 Demon Imp | 125% HP, 120% ATK, 110% DEF |
| D-2 | Fire Temple | 🔥 Flame Guardian | 130% HP, 125% ATK, 115% DEF |

---

## Planned Features (Not Yet Implemented)

### 🏰 Tower System
- 250 floors (50 per rank tier)
- Clear floors to ascend: E→D→C→B→A→S
- Checkpoints every 10 floors
- Boss fights on floors 10, 20, 30...
- See: `.agent/workflows/tower-system.md`

### 🏪 Shop Redesign
Currently disabled ("Under Renovation"). Planned features:
- **Consumables:** Potions, Keys, Tokens
- **Shadow Enhancement:** Upgrade extracted shadows
- **Daily Deals:** Rotating special offers

### Future Considerations
- PvP battles between players
- Guild/Party system
- Events and seasonal content
- Equipment/Gear system
- Skill trees per class
- Gate difficulty tiers (Normal/Hard)
- Weekly raid gates
- Gate streak bonuses

---

## Current Commands

| Command | Description |
|---------|-------------|
| `/start` | Begin tutorial and create character |
| `/hunt` | Battle random monsters (40% key drop) |
| `/gate` | Select and enter dungeon gates (boss battles) |
| `/draw` | Summon new hunters using Essence Stones |
| `/ascend` | Consume duplicates to upgrade hunters |
| `/arise` | Extract shadow from boss (Lv.5+) |
| `/profile` | View your hunter status & Essence Stones |
| `/daily` | View and claim daily quest |
| `/inv` | View your hunter collection |
| `/leaderboard` | View rankings |
| `/help` | Command guide |
| `/shop` | Coming soon |
| `/dev` | Developer testing (owner only) |

---

## Key Files

```
commands/
├── start.js      # Creates user + routes to tutorial
├── tutorial.js   # 9-step onboarding flow
├── hunt.js       # Monster battles with quest tracking
├── gate.js       # Boss dungeons with selection UI
├── arise.js      # Shadow extraction
├── profile.js    # Player stats (redesigned)
├── daily.js      # Daily quest system
├── leaderboard.js
├── help.js
├── shop.js       # Disabled
└── dev.js        # Admin testing

services/
├── battleService.js   # Combat simulation
├── cooldownService.js # 20 hunts per cooldown
├── rewardService.js   # XP/Gold calculation
├── systemUI.js        # Embed builders
├── tutorialService.js # Tutorial helpers
└── userService.js     # Level up, stats

models/
├── User.js       # Includes dailyQuest field
└── Monster.js

utils/
└── constants.js  # Game balance values + gate data
```

---

## Balance Constants

```javascript
COOLDOWNS: {
  HUNT_COOLDOWN: 60,      // minutes
  HUNTS_PER_COOLDOWN: 20
}

BATTLE: {
  MAX_TURNS: 12,
  DODGE_RATE_PER_5_SPEED: 0.02,  // 2% per 5 speed
  MAX_DODGE_CHANCE: 0.20,         // 20% max
  DOUBLE_ATTACK_SPEED_DIFF: 10,
  DOUBLE_ATTACK_CHANCE: 0.30      // 30%
}

ARISE: {
  BASE_SUCCESS_RATE: 0.50,
  SHADOW_HP_RATIO: 0.70,
  UNLOCK_LEVEL: 5,
  FIRST_ARISE_GUARANTEED: true
}

GATE_REWARDS: {
  XP_MULTIPLIER: 2.0,
  GOLD_MULTIPLIER: 2.0
}

KEY_DROP_CHANCE: 0.40  // 40% from hunts

DAILY_QUEST: {
  DURATION_HOURS: 24,
  REWARDS: { GOLD: 150, XP: 50, KEYS: 2 },
  TASKS: [
    { id: 'hunts', description: 'Complete 3 Hunts', target: 3 },
    { id: 'wins', description: 'Win 2 Battles', target: 2 },
    { id: 'gates', description: 'Clear 1 Gate', target: 1 }
  ]
}

GACHA: {
  SINGLE_COST: 100,
  MULTI_COST: 900,
  SSR_RATE: 0.02,
  HARD_PITY: 90,
  ASCENSION_BONUS: 0.05
}
```

---

## Recent Updates (2026-01-27)

### Gate System Redesign ✅
- Added gate selection UI with dropdown menu
- 5 E-rank gates with unique bosses
- Percentage-based boss stats for easy balancing
- 2x rewards for gate clears
- Rank-gated access

### Daily Quest System ✅
- Task-based daily quests (3 tasks)
- 24-hour timer with auto-expiration
- Auto-tracking in hunt/gate commands
- Claim button when complete
- 150g + 50 XP + 2 keys reward

### Profile Redesign ✅
- Cleaner 3-column layout
- Win rate calculation
- XP progress with percentage
- Hunter stats moved to footer

### Hunt Improvements ✅
- Increased key drop rate to 40%
- Visual notifications for key drops
- Level-up notifications in result embed

---

### Advanced Battle System ✅
- **Turn-based Combat**: Sort by speed, action log, and status effect processing.
- **Mana System**: Standardized mana regeneration based on hunter class.
- **Special Abilities**: Support for `aoe_damage`, `self_heal`, `self_buff`, and `execute`.
- **UI Enhancements**: Added mana bars and status effect icons (`☠️`, `🔥`, `🆙`).
- **Safety Hardening**: Added robust defaults to prevent `NaN` crashes.

*Last Updated: 2026-01-29*
