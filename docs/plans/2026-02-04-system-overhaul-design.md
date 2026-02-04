# Solo Leveling Bot - System Overhaul Design

**Date:** 2026-02-04
**Status:** Approved
**Goal:** Longer engagement, more strategic depth, better progression feel

---

## Table of Contents

1. [Core Progression Loop](#1-core-progression-loop)
2. [Combat & Skill System](#2-combat--skill-system)
3. [Stamina System](#3-stamina-system)
4. [Shadows & Arise System](#4-shadows--arise-system)
5. [Shadow Fragment System](#5-shadow-fragment-system)
6. [Raid System](#6-raid-system)
7. [Start Command & Hunter Bureau](#7-start-command--hunter-bureau)
8. [Opponent Scaling](#8-opponent-scaling)
9. [Content Introduction](#9-content-introduction)
10. [Implementation Priority](#10-implementation-priority)

---

## 1. Core Progression Loop

### Rank System

Players start at **F-rank** and grind their way to S-rank:

```
F → E → D → C → B → A → S
```

Each rank unlocks:
- Gates of that rank and below (A-rank = access A, B, C, D, E, F gates)
- Higher stamina cap
- Better daily rewards multiplier

### Rank-Up Requirements

| Rank Up | Level | Gates Cleared | Tower Floor | Gold Cost |
|---------|-------|---------------|-------------|-----------|
| F → E   | 5     | 5             | 5           | 1,000     |
| E → D   | 12    | 20            | 15          | 10,000    |
| D → C   | 20    | 50            | 30          | 30,000    |
| C → B   | 35    | 100           | 50          | 75,000    |
| B → A   | 50    | 200           | 75          | 200,000   |
| A → S   | 70    | 500           | 100         | 500,000   |

### Starter Hunter

- Every player gets a **guaranteed SR hunter** matching their chosen class
- This is their main combat unit from the start
- Can pull more hunters via gacha later

---

## 2. Combat & Skill System

### Combat Flow

1. Turn-by-turn normal attacks (based on speed)
2. Both hunter AND monster build mana from dealing/taking damage
3. When either side hits 100 mana → signature skill fires automatically
4. Combat continues until someone wins

### Mana Generation

| Action | Mana Gained |
|--------|-------------|
| Deal damage | 15-25 (based on damage dealt) |
| Take damage | 20-30 (based on damage taken) |
| Per turn passive | +5 |

### Signature Skill Evolution

Each hunter has **ONE signature skill** that evolves at level thresholds:

| Hunter Level | Skill State | Example (Fire Mage) |
|--------------|-------------|---------------------|
| 1-14         | Basic       | "Fireball" - 130% ATK damage |
| 15-29        | Enhanced    | "Inferno Blast" - 160% ATK + Burn (3 turns) |
| 30+          | Mastered    | "Meteor Strike" - 200% ATK + Burn + 30% DEF Break |

### Class Skill Themes (Raid-Ready)

| Class | Role in Raids | Skill Effects |
|-------|---------------|---------------|
| **Mage** | DPS / Debuffer | High damage + Defense Break + Burn |
| **Assassin** | DPS / Sustain | Burst damage + Lifesteal + Bleed |
| **Tank** | Protector / Buffer | Self-heal + Team Defense Buff + Taunt |
| **Fighter** | Bruiser / Hybrid | Balanced damage + Minor heal + Attack Buff |

### Starter Hunter Skills

**Mage - "Aria, Flame Initiate"**
| Level | Skill | Effect |
|-------|-------|--------|
| 1-14 | Fireball | 130% ATK damage |
| 15-29 | Inferno Blast | 160% ATK + Burn (5% HP/turn, 3 turns) |
| 30+ | Meteor Strike | 200% ATK + Burn + 30% DEF Break (2 turns) |

**Assassin - "Kira, Shadow Blade"**
| Level | Skill | Effect |
|-------|-------|--------|
| 1-14 | Shadow Cut | 140% ATK damage |
| 15-29 | Phantom Slash | 170% ATK + 15% Lifesteal |
| 30+ | Death Mark | 220% ATK + 20% Lifesteal + Execute (+50% vs <30% HP) |

**Tank - "Gorr, Iron Wall"**
| Level | Skill | Effect |
|-------|-------|--------|
| 1-14 | Shield Bash | 100% ATK + Heal 10% Max HP |
| 15-29 | Fortress | 120% ATK + Heal 15% + +30% DEF Buff (3 turns) |
| 30+ | Unbreakable | 150% ATK + Heal 25% + +50% DEF Buff + Taunt (2 turns) |

**Fighter - "Rex, Young Warrior"**
| Level | Skill | Effect |
|-------|-------|--------|
| 1-14 | Power Strike | 120% ATK damage |
| 15-29 | Blade Storm | 150% ATK + +20% ATK Buff (3 turns) |
| 30+ | Limit Break | 180% ATK + +30% ATK Buff + Heal 10% HP |

---

## 3. Stamina System

### Stamina Scaling with Rank

| Rank | Base Stamina | Max at Lv.30 | Full Refill Time |
|------|--------------|--------------|------------------|
| F    | 50           | 195          | ~16 hours        |
| E    | 60           | 205          | ~17 hours        |
| D    | 75           | 220          | ~18 hours        |
| C    | 90           | 235          | ~19 hours        |
| B    | 110          | 255          | ~21 hours        |
| A    | 130          | 275          | ~23 hours        |
| S    | 150          | 295          | ~24 hours        |

**Formula:** `baseStamina[rank] + (level * 5)`

### Activity Costs

| Activity | Stamina Cost |
|----------|--------------|
| Hunt     | 5            |
| F-Gate   | 10           |
| E-Gate   | 15           |
| D-Gate   | 25           |
| C-Gate   | 40           |
| B-Gate   | 60           |
| A-Gate   | 80           |
| S-Gate   | 100          |
| Tower (per floor) | 3   |

### Stamina Regeneration

- **1 stamina per 5 minutes** (time-based)
- Future: Consumables can instant-restore stamina

---

## 4. Shadows & Arise System

### Dungeon Break

Random chance during gate runs to trigger a **Dungeon Break**:

| Gate Rank | Break Chance | Boss Power Multiplier |
|-----------|--------------|----------------------|
| F         | 5%           | 1.5x                 |
| E         | 8%           | 1.6x                 |
| D         | 10%          | 1.8x                 |
| C         | 12%          | 2.0x                 |
| B         | 15%          | 2.2x                 |
| A         | 18%          | 2.5x                 |
| S         | 20%          | 3.0x                 |

- Gate turns red, stronger boss spawns
- Higher risk, higher reward
- **Only Dungeon Break bosses can be extracted via Arise**
- Dungeon Break shadows are always **Epic or Legendary**

### Shadow Combat Roles

**A. Passive Resonance (Always Active)**
- Squad shadows boost hunter stats
- 10% of total shadow stats added to hunter

**B. Assist Attacks (During Combat)**
- 30% chance per turn for a shadow to attack
- Shadow uses its own ATK stat
- Higher rarity shadows = stronger assists

### Shadow Growth

- Shadows level up when used in combat
- Gain XP from hunts and gates where they assist
- Stats increase with level

---

## 5. Shadow Fragment System

### Gacha-Linked Fragments

Every hunter gacha pull gives bonus shadow fragments:

| Pull Type | Fragments |
|-----------|-----------|
| Single Pull (100 Essence) | 1-3 |
| Multi Pull (900 Essence) | 10-30 |

**Average:** ~20 fragments per multi → ~10 multis for one shadow pull

### Shadow Pack

Separate gacha pool, costs **200 fragments** (no Essence Stones):

| Rarity | Rate | Examples |
|--------|------|----------|
| Common | 50% | Goblin, Skeleton, Slime |
| Rare | 35% | Orc, Imp, Wolf |
| Epic | 13% | Shadow Knight, Phoenix, Golem |
| Legendary | 2% | Dungeon Break bosses (weaker versions) |

**No pity system** for shadow pack.

### Shadow Pack vs Dungeon Break

| Source | Pros | Cons |
|--------|------|------|
| **Shadow Pack** | Guaranteed pull, grindable | Random rarity, weaker stats |
| **Dungeon Break** | Epic/Legendary, full boss power, unique skills | Rare chance, must win fight |

**Dungeon Break shadows have 20% higher base stats** than same rarity from pack.

### Shadow Pool Examples

**Common Pool:**
- Goblin Soldier (Nature, Passive: Thorns)
- Skeleton Grunt (Dark, Active: Bone Throw)
- Slime (Water, Passive: Regen)

**Rare Pool:**
- Orc Warrior (Nature, Active: War Cry - ATK buff)
- Flame Imp (Fire, Passive: Burn on hit)
- Ice Wolf (Water, Active: Frost Bite - Slow)

**Epic Pool:**
- Shadow Knight (Dark, Active: Def Break + Passive: Lifesteal)
- Phoenix Hatchling (Fire, Active: Revive once)
- Stone Golem (Nature, Passive: 20% damage reduction)

---

## 6. Raid System

### Team Composition

**2 Hunters + 1 Shadow** per raid team.

### Combat Model

**Combined Stats:**
```
Team HP  = Hunter1 HP + Hunter2 HP + Shadow HP
Team ATK = Hunter1 ATK + Hunter2 ATK + Shadow ATK
```

**Boss:**
```
Boss HP  = Massive pool (15,000+)
Boss ATK = Hits your combined Team HP
```

### Combat Flow

```
Each Round:
  → Your Team deals [Team ATK] damage to Boss HP
  → Boss deals [Boss ATK] damage to Team HP
  → Passives trigger (Life Sap, Burn, etc.)
  → Current position's mana fills
```

### Sequential Skill Activation

Skills fire **one at a time** with mana filling **sequentially**:

```
Position 1 mana fills → Skill 1 fires →
  Position 2 mana fills → Skill 2 fires →
    Position 3 mana fills → Skill 3 fires →
      Cycle resets to Position 1
```

During each charge phase:
- Normal combined damage happens every round
- All passives are always active
- Only the current position's mana bar is filling

### Skill Types

| Unit Type | Passive | Active |
|-----------|---------|--------|
| Passive Only | ✓ Always working | ✗ None |
| Active Only | ✗ None | ✓ Fires at 100 mana |
| Hybrid | ✓ Always working | ✓ Fires at 100 mana |
| Active → Passive | ✗ None | ✓ Applies DoT/debuff that becomes passive |

### Stacking Effects

| Effect | Max Stacks | Per Stack |
|--------|------------|-----------|
| Poison | 3 | +5% HP/round |
| Burn | 3 | +4% HP/round |
| Bleed | 5 | +3% HP/round |
| Def Break | 2 | -20% DEF |
| ATK Down | 2 | -15% ATK |

### Boss Resistance

Bosses can resist status effects:

| Effect | Base Apply Chance | Boss Resist | Final Chance |
|--------|-------------------|-------------|--------------|
| Poison | 80% | 30% resist | ~56% success |
| Burn | 80% | 25% resist | ~60% success |
| Def Break | 70% | 40% resist | ~42% success |
| Stun | 50% | 60% resist | ~20% success |

Resistance varies by boss:
- Fire Boss: 80% Burn resist, 0% Freeze resist
- Undead Boss: Immune to Poison, weak to Light
- Demon King: High resist to everything (endgame)

### Position Strategy

| Position | Best For | Why |
|----------|----------|-----|
| 1 | Def Break / Debuffs | Fires first, all later skills benefit |
| 2 | Main DPS | Hits while debuffs active |
| 3 | Utility / Sustain | Late but supports survival |

### Raid UI Example

```
╔═══════════════════════════════════════════╗
║  RAID BOSS: Demon King    HP: 15,000      ║
╠═══════════════════════════════════════════╣
║  YOUR TEAM                HP: 3,200       ║
╠═══════════════════════════════════════════╣
║  SKILL QUEUE:                             ║
║  [1] Hunter    ████████░░ 80/100  ← NOW   ║
║  [2] Hunter    ░░░░░░░░░░ NEXT            ║
║  [3] Shadow    ░░░░░░░░░░ WAITING         ║
╚═══════════════════════════════════════════╝
```

---

## 7. Start Command & Hunter Bureau

### Onboarding Flow

```
/start
   ↓
"Welcome to the Hunter Bureau..."
   ↓
[Class Selection] → Mage / Assassin / Tank / Fighter
   ↓
"Evaluating your mana signature..."
   ↓
[Dramatic Reveal] → F-RANK (always)
   ↓
"Every S-Rank started somewhere. Here is your partner."
   ↓
[Receive SR Starter Hunter] → Matches chosen class
   ↓
[Training Battle] → Tutorial fight vs weak monster
   ↓
"Your hunter license has been issued."
   ↓
[Starter Pack] → 500g, 3 Gate Keys, 50 Stamina Restore
   ↓
Tutorial Complete → Unlocks all commands
```

### Starter Hunter Pool

| Class | Starter Hunter | Element | Signature Skill |
|-------|---------------|---------|-----------------|
| Mage | "Aria, Flame Initiate" | Fire | Fireball → Inferno → Meteor |
| Assassin | "Kira, Shadow Blade" | Dark | Shadow Cut → Phantom Slash → Death Mark |
| Tank | "Gorr, Iron Wall" | Nature | Shield Bash → Fortress → Unbreakable |
| Fighter | "Rex, Young Warrior" | Light | Power Strike → Blade Storm → Limit Break |

All SR rarity, balanced stats for their class.

### Hunter Bureau Evaluation (Flavor Text)

```
"Mana Pressure: 12.4 PSI... Low"
"Combat Aptitude: C-Grade"
"Awakening Potential: Unknown"

RESULT: F-RANK HUNTER
"Don't be discouraged. Ranks can change."
```

---

## 8. Opponent Scaling

### Hunt Monster Scaling

Monsters in hunts scale based on **hunter level + player rank**:

```
Base Power = Hunter Stats × 0.75
Rank Modifier = { F: 1.0, E: 1.1, D: 1.2, C: 1.35, B: 1.5, A: 1.7, S: 2.0 }
Variance = Random 0.85 - 1.15

Final Monster = Base Power × Rank Modifier × Variance
```

### Gate Boss Scaling

Gate bosses scale to player's **current hunter**:

```
Boss Power = Hunter Stats × Gate Multiplier × Rank Tier
```

| Gate Rank | Tier Multiplier | Dungeon Break |
|-----------|-----------------|---------------|
| F         | 1.0             | 1.5           |
| E         | 1.1             | 1.65          |
| D         | 1.25            | 1.9           |
| C         | 1.4             | 2.1           |
| B         | 1.6             | 2.4           |
| A         | 1.85            | 2.8           |
| S         | 2.2             | 3.3           |

### Progression Milestones

| Milestone | Reward/Unlock |
|-----------|---------------|
| First Gate Clear | "Gate Breaker" title |
| Reach E-Rank | Unlocks E-Gates, +10 base stamina |
| Hunter Level 15 | Skill Evolution notification |
| First Arise | Shadow army begins |
| Reach D-Rank | "Rising Hunter" title |
| Hunter Level 30 | Mastered Skill unlocked |
| 100 Gates Cleared | "Veteran" title |
| Reach S-Rank | "Monarch" title, endgame unlocked |

---

## 9. Content Introduction

### Banner System

| Banner | Duration | After Ends |
|--------|----------|------------|
| Standard | Permanent | — |
| Featured | 1-2 weeks | Hunter joins Standard |
| Event | 2-4 weeks | May return next year OR never |
| Collab | Limited | Never returns (exclusive) |

### Event Types

| Event Type | Hunters | Monsters | Rewards |
|------------|---------|----------|---------|
| **Seasonal** (Halloween, Xmas) | Limited banner | Event gate + boss | Exclusive shadows |
| **Story** (Demon Invasion) | Featured banner | Raid boss | Titles, cosmetics |
| **Collab** (Anime crossover) | Collab banner | Themed gate | Unique fragments |
| **Anniversary** | All rate-up | World boss | Free pulls, gifts |

### Monster Introduction

| Method | Example |
|--------|---------|
| Gate expansion | New C-Rank gate added with 2 new monsters |
| Dungeon Break pool | New legendary boss added to D+ breaks |
| Event gate | Halloween gate with Pumpkin King |
| Raid rotation | Monthly raid boss changes |

### Content Calendar Example

| Week | Hunter Banner | Monster Update |
|------|---------------|----------------|
| 1 | "Kira, Shadow Blade" (SSR) | — |
| 2 | — | New D-Rank gate + boss |
| 3 | "Elara, Ice Queen" (UR) | — |
| 4 | Event: Halloween Banner | Halloween gate, Pumpkin King boss |

---

## 10. Implementation Priority

### Phase 1: Core Overhaul
1. Add F-rank to rank system
2. Update rank-up requirements
3. Revise stamina constants (rank-based scaling)
4. Simplify skill system to signature skill + evolution
5. Update `/start` command for new onboarding

### Phase 2: Shadow System
6. Implement shadow fragment drops on gacha pulls
7. Create `/shadow pull` command for shadow pack
8. Update Dungeon Break to be only source of Arise
9. Buff shadow combat role (10% resonance, 30% assist)

### Phase 3: Raid System
10. Design raid boss data model
11. Implement combined HP/ATK combat
12. Build sequential skill activation system
13. Add passive/active skill distinction
14. Create boss resistance system

### Phase 4: Content Pipeline
15. Implement banner system
16. Create event framework
17. Add new hunters and monsters
18. Build seasonal event templates

---

## Technical Notes

### Database Changes Required

**User Model:**
- Add `rank` field with 'F' as default (currently starts at 'E')
- Add `shadowFragments` field
- Update stamina calculation to use rank

**Hunter Model:**
- Simplify skill system to single `signatureSkill` with `evolutionTier`

**New Models:**
- `RaidBoss` - Boss stats, resistances, rewards
- `Banner` - Active banners, rates, end dates
- `Event` - Event configuration, rewards

### Constants Updates

```javascript
// New rank system
RANKS: ['F', 'E', 'D', 'C', 'B', 'A', 'S'],

// Stamina by rank
STAMINA_BASE: {
  F: 50, E: 60, D: 75, C: 90, B: 110, A: 130, S: 150
},

// Activity costs
STAMINA_COSTS: {
  HUNT: 5,
  GATE_F: 10, GATE_E: 15, GATE_D: 25,
  GATE_C: 40, GATE_B: 60, GATE_A: 80, GATE_S: 100,
  TOWER: 3
},

// Fragment rewards
FRAGMENT_REWARDS: {
  SINGLE_PULL: { min: 1, max: 3 },
  MULTI_PULL: { min: 10, max: 30 }
},
SHADOW_PACK_COST: 200
```

---

*Design approved: 2026-02-04*
