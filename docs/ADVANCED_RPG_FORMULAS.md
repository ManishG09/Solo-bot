# ⚔️ Solo Leveling: ANTIGRAVITY CORE (LOCKED v1.0)

This is the **authoritative specification** for the Solo Leveling RPG engine. All mathematical models, progression gates, and combat mechanics are defined here.

---

## 1️⃣ ENTITY & PROGRESSION FLOW
- **USER (PLAYER)**: Control unit. Progression (Level) dictates authority (Gate access, Shadows, Rank). User does NOT fight.
- **HUNTERS (GACHA)**: Primary combat units. Independent leveling but capped by User Level.
- **SHADOWS (ARISE)**: Support units. Unlocked via progression.

**LEVEL CAPS:**
- `USER_LEVEL_CAP` = 30
- `HUNTER_LEVEL_CAP` = `USER_LEVEL`
- `SHADOW_LEVEL_CAP` = `floor(USER_LEVEL * 0.8)`

---

## 2️⃣ ATTRIBUTE & STAT ENGINE
No direct ATK/HP leveling. All combat stats are derived from 5 core Attributes.

### A. Primary Attributes
- **STR** (Strength) | **VIT** (Vitality) | **AGI** (Agility) | **INT** (Intelligence) | **PER** (Perception)

### B. Attribute → Combat Stat Formulas
*Calculated stats are multiplied by 10 for internal battle scaling.*

- **ATK**: `(STR * 2.0) + (AGI * 0.8) + (INT * 0.5)`
- **DEF**: `(VIT * 1.8) + (STR * 0.7) + (PER * 0.5)`
- **HP**: `50 + (VIT * 6.0) + (STR * 1.5)`
- **SPD**: `(AGI * 1.6) + (PER * 1.0)`
- **CRIT_PERCENT**: `min(PER * 0.15, 25)`

### C. Rarity & Bias (Global Modifiers)
- **Rarity**: COMMON (1.2x), RARE (1.6x), SR (1.8x), UR (2.0x).
- **Stat Bias**: Hidden dev lever (Range: 0.95 - 1.10).

**Final Stat Calculation:**
`floor(DERIVED_STAT * RARITY_MULTIPLIER * STAT_BIAS)`

---

## 3️⃣ COMBAT MATHEMATICS

### A. Damage Formula (Ratio-Based)
`damage = (((BASE_ATK / max(1, DEF)) * (ATK / 2.9) + (2200 / max(1, DEF))) / 3 * ELEMENT_MOD * CRIT_MOD)`
- **BASE_ATK**: Card original level 1 stat.
- **CRIT_MOD**: 1.75x.
- **Final Damage**: `max(1, floor(damage))`.

### B. Mana Engine (Anti-Stall)
`mana_gained = min((REGEN * HP_MOD) + (floor(2 * regen / round) * SPD_MOD), floor(MAX_MANA * 0.35))`
- **HP_MOD**: `clamp(2 - (curr_hp / base_hp), 0.5, 1.8)`.
- **SPD_MOD**: `clamp(spd / opp_spd, 0.7, 1.4)`.

### C. Group Element Scaling
`mult = 1 + (sign(sum) * sqrt(abs(sum) / (Opponents * Allies)))`
- **Clamp**: `0.65x` to `1.60x`.

---

## 4️⃣ GROWTH & RANK PROGESSION

### A. Attribute Growth
- **User**: +5 Points per Level.
- **Hunters (Fixed)**: 
  - TANKER (+1 STR, +2 VIT) | ASSASSIN (+1 STR, +2 AGI)
  - MAGE (+2 INT, +1 PER) | FIGHTER (+2 STR, +1 VIT)
  - RANGER (+2 AGI, +1 PER)

### B. Shadow Scaling
`SHADOW_STAT_MULT += 0.04` (per level).
- Applied to ATK, DEF, HP. Shadows ≈ 30-35% Hunter power.
- **Role Mods**: DPS (1.1x ATK), TANK (1.15x HP, 1.1x DEF), SUPPORT (1.05x DEF).

### C. Rank Gating
`RANK_POWER = (PRIMARY_STAT * 0.55) + (SECONDARY_STAT * 0.45)`

| Rank | Threshold | Floor Req |
| :--- | :--- | :--- |
| **F** | 56 | - |
| **E** | 70 | 10 |
| **D** | 88 | 20 |
| **C** | 109 | 35 |
| **B** | 137 | 55 |
| **A** | 171 | 80 |
| **S** | 214 - 256 | 120 |

---

## 5️⃣ LEVEL GAP MODIFIER
- **Level Gap >= 20**: Deal 1.5x damage, Receive 0.5x damage.
- **Level Gap <= -20**: Deal 0.3x damage, Receive 2.0x damage.

---

## 🔒 FINAL STATUS
**ANTIGRAVITY CORE: COMPLETE**
DO NOT MODIFY CORE MATH. ONLY ADD CONTENT.
