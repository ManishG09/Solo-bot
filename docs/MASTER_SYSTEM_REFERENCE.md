# Antigravity System Reference (v1.0)
> **Technical Manual & Logic Reference**
> *Use this document to verify system consistency with other LLMs.*

---

## 1. Core Formulas (Antigravity Engine)
Located in: `services/battleService.js`

### A. Attribute Scaling (Derivation)
Base Stats are derived from the 5 Attributes:
- **ATK** = `(STR * 2.0) + (AGI * 0.8) + (INT * 0.5)`
- **DEF** = `(VIT * 1.8) + (STR * 0.7) + (PER * 0.5)`
- **HP** = `50 + (VIT * 6.0) + (STR * 1.5)`
- **SPD** = `(AGI * 1.6) + (PER * 1.0)`

### B. Combat Logic
**1. Rarity Multipliers (Advantage Curve)**
| Rarity | Multiplier |
| :--- | :--- |
| Common | 1.00 |
| Rare | 1.12 |
| SR | 1.25 |
| SSR | 1.40 |
| UR | 1.60 |

**2. Damage Calculation (Ratio-Based)**
```javascript
Damage = [ ((BaseAtk / Def) * (Atk / 2.9) + (2200 / Def)) / 3 ] * ElementMod * CritMod
```
- **Element Matchup**: Fire > Nature > Water > Fire (1.5x Advantage, 0.67x Disadvantage). Light <> Dark (1.5x Both ways).
- **Crit**: Base Damage * 1.75. Chance = `PER * 0.15%`.

**3. Anti-Stall Mana Engine**
Regen is dynamic per action to prevent infinite stalling.
- `HP_MOD` = Increases as HP drops (Comeback mechanic).
- `SPD_MOD` = Faster units regen slightly less per turn to balance action economy.
- **Formula**: `(REGEN * HP_MOD) + floor(2 * REGEN / ROUND) * SPD_MOD`.
- **Decay**: `2 * REGEN / ROUND` ensures mana dries up in long battles.

---

## 2. Progression Systems

### A. Rank Ascension (`/rankup`)
Requirements to promote Hunter Rank:

| Rank Transition | Level | Gold | Gate Clears | Tower Floor |
| :--- | :--- | :--- | :--- | :--- |
| **E ➔ D** | 10 | 2,000 | 5 | 5 |
| **D ➔ C** | 20 | 8,000 | 20 | 15 |
| **C ➔ B** | 35 | 20,000 | 50 | 30 |
| **B ➔ A** | 50 | 50,000 | 100 | 50 |
| **A ➔ S** | 65 | 100,000 | 200 | 75 |

**Benefits**:
- **Daily Gold**: +20% per Rank.
- **Shop**: -5% Prices per Rank.

### B. The Demon's Tower (`/tower`)
- **Scaling**: Enemy stats increase by **10% per Floor** (`1.0 + Floor * 0.1`).
- **Guardians**: Every 5th floor (5, 10, 15...) drops **Essence Stones**.
- **Checkpoint**: Progress is saved. Dying does not de-level the floor.

### C. Shadow Extraction (`/arise`)
- **Success Rate**: 3 Attempts per mob (70% ➔ 50% ➔ 30%).
- **Shadow Stats**: Inherits **80%** of the original monster's stats.
- **Resonance**: Active Squad adds **5%** of their total stats to the Player.

---

## 3. Command Glossary

### Combat & Grinding
- **`/hunt`**: Basic XP grinding. Consumes stamina.
- **`/gate`**: Boss raids. Higher rewards, requires Keys.
- **`/tower`**: Challenge mode. Climb floors for rank requirements.

### Progression
- **`/profile`**: View Stats, Rank, and distribute AP (Attribute Points).
- **`/rankup`**: Check or execute rank promotion.
- **`/inventory`**: View items and equipment.

### Shadows
- **`/arise`**: Extract a shadow from the last killed monster.
- **`/shadow list`**: View your shadow army.
- **`/shadow squad`**: Assign up to 3 shadows to battle with you.

### Economy
- **`/daily`**: Claim Gold/XP. Scales with Rank.
- **`/shop`**: Buy Potions and Keys.
- **`/draw`**: Gacha system for Hunters (Essence Stones).

---

## 4. Features Implemented (Changelog)

### Phase 1: The Attribute Refactor
- [x] **5 Core Attributes**: STR, VIT, AGI, INT, PER added to all entities.
- [x] **Database Migration**: All legacy users migrated to new schema.
- [x] **Dynamic Stats**: HP/ATK/DEF/SPD now mathematically derived from Attributes.

### Phase 2: The Antigravity Battle Engine
- [x] **Ratio-Based Damage Formula**: Replaced flat values with complex scaling.
- [x] **Anti-Stall Mana System**: Dynamic regen decay to prevent infinite battles.
- [x] **Elemental System**: 5-Type Chart (Fire, Water, Nature, Light, Dark).
- [x] **Status Effects**: Poison, Bleed, Stun, Regeneration support.
- [x] **Critical Hits**: Perception-based critical strike chance (175% Dmg).

### Phase 3: The Shadow Monarch System
- [x] **`/arise` Command**: Extract beaten monsters into Shadows.
- [x] **Shadow Squads**: Assign up to 3 Shadows to fight alongside you.
- [x] **Resonance**: Squad stats passively boost the Player (5%).
- [x] **Shadow Assists**: 15% chance for Shadows to attack mid-turn.
- [x] **Visuals**: "Arise" animation and squad UI integration.

### Phase 4: Tower & Rank Ascension
- [x] **The Demon's Tower**: Infinite scaling dungeon (`/tower`).
- [x] **Guardian Floor System**: Special bosses every 5 floors.
- [x] **Rank Up System**: E through S Rank promotion (`/rankup`).
- [x] **Soft-Cap Enforcement**: Rank requirements (Level, Gold, Tower progress).

