# DISCORD RPG GAME BOT – COMPLETE MVP SPECIFICATION
## VERSION: v1.2.0 (PRODUCTION-READY CLAN TEST BUILD)

---

## TABLE OF CONTENTS
1. Project Overview
2. Tech Stack & Dependencies
3. Database Schema
4. Hunter System
5. Monster System
6. Combat Mechanics & Formulas
7. Hunt/Battle System
8. Cooldown & Limit System
9. Economy System
10. Onboarding & Tutorial
11. Commands Reference
12. Leaderboard System
13. Anti-Spam & Security
14. Error Handling & Logging
15. Testing Requirements
16. Deployment Checklist
17. Clan Testing Goals

---

## 1. PROJECT OVERVIEW

### Goal
Create a Discord RPG bot where players collect hunters, battle monsters, gain XP/gold, and compete on leaderboards.

### Core Loop
1. Player starts with 1 random hunter
2. Use `/hunt` to battle monsters automatically
3. Win battles → earn XP + gold
4. Level up hunters → unlock harder content
5. Buy new hunters from shop
6. Compete on leaderboards

### MVP Scope (What's IN)
✅ 10 unique hunters with 3 rarities (Common/Rare/Epic)
✅ 8 monster types with level scaling
✅ Auto-battle system with real-time embeds
✅ Type effectiveness (Fire/Water/Nature/Dark/Light)
✅ Special abilities (20% proc rate)
✅ Progressive cooldown system
✅ Daily hunt limits with new player grace period
✅ Shop system (hunter packs)
✅ Leaderboards (Level, Gold, Wins)
✅ Anti-spam protection
✅ Persistent MongoDB storage

### MVP Scope (What's OUT - Future Updates)
❌ PvP arena
❌ Guild/clan system
❌ Item/equipment system
❌ Skill trees
❌ Raid bosses
❌ Trading system
❌ Multi-hunter teams

---

## 2. TECH STACK & DEPENDENCIES

### Required Software
- **Node.js** 18+ (LTS recommended)
- **MongoDB** 6.0+ (local or MongoDB Atlas free tier)
- **Discord Bot Token** (from Discord Developer Portal)

### NPM Dependencies
```json
{
  "dependencies": {
    "discord.js": "^14.14.1",
    "mongoose": "^8.0.0",
    "dotenv": "^16.3.1",
    "node-cron": "^3.0.3",
    "winston": "^3.11.0"
  },
  "devDependencies": {
    "nodemon": "^3.0.2",
    "jest": "^29.7.0"
  }
}
```

### Environment Variables (.env)
```env
DISCORD_TOKEN=your_bot_token_here
MONGODB_URI=mongodb://localhost:27017/discord-rpg
NODE_ENV=production
LOG_LEVEL=info
```

### Discord Bot Permissions Required
- Send Messages
- Embed Links
- Add Reactions
- Read Message History
- Use Slash Commands

### Discord Intents Required
```javascript
GatewayIntentBits.Guilds,
GatewayIntentBits.GuildMessages
```

---

## 3. DATABASE SCHEMA

### User Collection (MongoDB)
```javascript
{
  _id: ObjectId,
  userId: String,              // Discord user ID (indexed, unique)
  username: String,            // Discord username
  discriminator: String,       // Discord #0000
  
  // Player Stats
  level: Number,               // Default: 1
  xp: Number,                  // Default: 0
  xpToNextLevel: Number,       // Formula: level * 100
  gold: Number,                // Default: 100 (starter gold)
  
  // Hunter Management
  activeHunterId: String,      // Currently equipped hunter
  hunters: [{
    hunterId: String,          // Format: "hunter_fire_dragon"
    name: String,              // "Fire Dragon"
    rarity: String,            // "Common" | "Rare" | "Epic"
    type: String,              // "Fire" | "Water" | "Nature" | "Dark" | "Light"
    
    // Hunter Stats
    level: Number,             // Default: 1
    xp: Number,                // Default: 0
    maxHp: Number,             // Formula: baseHP + (level * 15)
    attack: Number,            // Formula: baseAtk + (level * 3)
    defense: Number,           // Formula: baseDef + (level * 2)
    speed: Number,             // Formula: baseSpeed + (level * 1)
    specialPower: Number,      // Formula: baseSP + (level * 2)
    
    // Cooldown Tracking
    consecutiveHunts: Number,  // 0-3 (resets on switch or 6h inactive)
    cooldownUntil: Date,       // Timestamp when cooldown ends
    lastUsed: Date,            // Last hunt timestamp
    
    // Stats Tracking
    totalHunts: Number,        // Total hunts with this hunter
    wins: Number,              // Wins with this hunter
    losses: Number,            // Losses with this hunter
    
    acquiredAt: Date           // When hunter was obtained
  }],
  
  // Daily Limits
  dailyHuntsUsed: Number,      // Resets at 00:00 UTC
  dailyHuntsMax: Number,       // 10 (normal) or 20 (new player)
  lastDailyReset: Date,        // Last reset timestamp
  
  // Hunt Queue
  queuedHunt: {
    mobId: String,             // Which monster to fight
    queuedAt: Date,            // When queued
    expiresAt: Date,           // Auto-delete after 30 min
    notificationSent: Boolean  // DM sent when ready
  },
  
  // Onboarding
  isNewPlayer: Boolean,        // First 24h grace period
  newPlayerExpiresAt: Date,    // When grace period ends
  tutorialCompleted: Boolean,  // Has seen tutorial
  
  // Anti-Spam
  softBanUntil: Date,          // Temporary ban timestamp
  huntAttempts: [{             // Sliding window for abuse detection
    timestamp: Date
  }],
  
  // Metadata
  createdAt: Date,             // Account creation
  lastActive: Date,            // Last command used
  totalHuntsAllTime: Number,   // Lifetime hunts
  totalWinsAllTime: Number,    // Lifetime wins
  totalGoldEarned: Number      // Lifetime gold earned
}
```

### Hunter Templates Collection (Static Data)
```javascript
{
  hunterId: String,            // "hunter_fire_dragon"
  name: String,                // "Fire Dragon"
  rarity: String,              // "Common" | "Rare" | "Epic"
  type: String,                // Element type
  
  // Base Stats (Level 1)
  baseHp: Number,              // 100-200 based on rarity
  baseAtk: Number,             // 15-30 based on rarity
  baseDef: Number,             // 5-15 based on rarity
  baseSpeed: Number,           // 10-25 based on rarity
  baseSpecialPower: Number,    // 15-35 based on rarity
  
  // Special Ability
  specialAbility: {
    name: String,              // "Flame Burst"
    description: String,       // "Deals 2x damage"
    procRate: Number,          // 0.20 (20%)
    damageMultiplier: Number,  // 2.0
    spCost: Number             // Special Power cost (10-30)
  },
  
  // Flavor
  description: String,         // Lore text
  emoji: String                // 🐉
}
```

### Monster Templates Collection (Static Data)
```javascript
{
  mobId: String,               // "mob_goblin"
  name: String,                // "Goblin"
  type: String,                // Element type
  
  // Level Scaling Formula
  baseHp: Number,              // HP at level 1
  baseAtk: Number,             // Attack at level 1
  baseDef: Number,             // Defense at level 1
  baseSpeed: Number,           // Speed at level 1
  baseSpecialPower: Number,    // Special Power at level 1
  
  // Rewards (per level)
  baseXpReward: Number,        // 20-50 based on difficulty
  baseGoldReward: Number,      // 10-30 based on difficulty
  
  // Special Ability
  specialAbility: {
    name: String,
    procRate: Number,
    damageMultiplier: Number
  },
  
  // Flavor
  description: String,
  emoji: String,               // 👹
  
  // Spawn Rules
  minPlayerLevel: Number,      // When mob starts appearing
  maxPlayerLevel: Number       // When mob stops appearing (null = always)
}
```

### Indexes (Performance)
```javascript
// Users
db.users.createIndex({ userId: 1 }, { unique: true })
db.users.createIndex({ level: -1 })
db.users.createIndex({ totalWinsAllTime: -1 })
db.users.createIndex({ gold: -1 })

// Hunters (embedded, no index needed)
// Monsters (static data, no index needed)
```

---

## 4. HUNTER SYSTEM

### 10 Hunters (MVP)

#### Common Hunters (70% drop rate)
1. **Forest Wolf** 🐺
   - Type: Nature
   - HP: 100 | ATK: 15 | DEF: 5 | SPD: 18 | SP: 20
   - Special: "Pack Tactics" (20% proc, 2x damage, 15 SP cost)

2. **Rock Golem** 🗿
   - Type: Nature
   - HP: 120 | ATK: 12 | DEF: 8 | SPD: 10 | SP: 15
   - Special: "Stone Skin" (20% proc, 2x damage, 10 SP cost)

3. **Ember Sprite** 🔥
   - Type: Fire
   - HP: 90 | ATK: 18 | DEF: 4 | SPD: 22 | SP: 25
   - Special: "Flame Burst" (20% proc, 2x damage, 20 SP cost)

4. **Frost Fox** ❄️
   - Type: Water
   - HP: 95 | ATK: 16 | DEF: 5 | SPD: 20 | SP: 22
   - Special: "Ice Shard" (20% proc, 2x damage, 18 SP cost)

5. **Shadow Bat** 🦇
   - Type: Dark
   - HP: 85 | ATK: 17 | DEF: 4 | SPD: 25 | SP: 23
   - Special: "Dark Screech" (20% proc, 2x damage, 17 SP cost)

#### Rare Hunters (25% drop rate)
6. **Thunder Lion** ⚡
   - Type: Light
   - HP: 140 | ATK: 22 | DEF: 8 | SPD: 19 | SP: 30
   - Special: "Lightning Strike" (20% proc, 2.5x damage, 25 SP cost)

7. **Aqua Serpent** 🐍
   - Type: Water
   - HP: 130 | ATK: 20 | DEF: 10 | SPD: 16 | SP: 28
   - Special: "Tidal Wave" (20% proc, 2.5x damage, 23 SP cost)

8. **Magma Titan** 🌋
   - Type: Fire
   - HP: 150 | ATK: 24 | DEF: 7 | SPD: 12 | SP: 27
   - Special: "Molten Rage" (20% proc, 2.5x damage, 22 SP cost)

#### Epic Hunters (5% drop rate)
9. **Celestial Phoenix** 🦅
   - Type: Light
   - HP: 180 | ATK: 30 | DEF: 12 | SPD: 23 | SP: 35
   - Special: "Divine Flames" (20% proc, 3x damage, 30 SP cost)

10. **Void Dragon** 🐉
    - Type: Dark
    - HP: 200 | ATK: 28 | DEF: 15 | SPD: 15 | SP: 35
    - Special: "Void Claw" (20% proc, 3x damage, 28 SP cost)

### Rarity Distribution
- **Common**: 70% (Hunters 1-5)
- **Rare**: 25% (Hunters 6-8)
- **Epic**: 5% (Hunters 9-10)

### Pity System
- After 10 consecutive pulls without Rare+
- Next pull guaranteed Rare or Epic
- Counter resets after successful Rare+ pull

### Hunter Leveling
- XP required: `currentLevel * 100`
- Max level in MVP: 20
- Stats per level:
  - HP: +15
  - ATK: +3
  - DEF: +2
  - SPD: +1
  - SP: +2

### Speed Stat Benefits
**Speed determines:**
1. **Turn Order** - Higher speed = attack first
2. **Double Attack Chance** - If SPD difference ≥ 10, faster unit gets 30% chance for extra attack
3. **Dodge Chance** - Every 5 SPD over opponent = +2% dodge chance (max 20%)

**Speed Ranges:**
- Slow (10-15): Tank builds, high DEF
- Medium (16-20): Balanced fighters
- Fast (21-25): Glass cannons, high dodge

### Special Power Stat Benefits
**Special Power determines:**
1. **SP Regeneration** - Regain 10% of max SP per turn
2. **Special Damage Scaling** - Higher SP = stronger special abilities
3. **SP Pool** - Max SP available for abilities

**SP Scaling Formula:**
```javascript
// Base special damage
baseSpecialDamage = normalAttack * abilityMultiplier

// Apply SP scaling
spBonus = (attacker.specialPower / 100) * 0.5  // 50% scaling
finalSpecialDamage = baseSpecialDamage * (1 + spBonus)

// Example: SP 35 gives +17.5% special damage
// Example: SP 20 gives +10% special damage
```

**SP Regeneration:**
```javascript
// Each turn, regenerate SP
regenAmount = Math.floor(maxSpecialPower * 0.10)  // 10% per turn
currentSP = Math.min(currentSP + regenAmount, maxSpecialPower)

// Special abilities cost SP to use
if (currentSP >= abilityCost && randomProc()) {
  currentSP -= abilityCost
  triggerSpecialAbility()
}
```

---

## 5. MONSTER SYSTEM

### 8 Monster Types

1. **Goblin** 👹 (Nature) - Levels 1-5
   - HP: 80 | ATK: 12 | DEF: 3 | SPD: 15 | SP: 18
   - Reward: 25 XP, 15 gold
   - Special: "Savage Strike" (15% proc, 2x damage, 12 SP)

2. **Slime** 💧 (Water) - Levels 1-5
   - HP: 70 | ATK: 10 | DEF: 5 | SPD: 12 | SP: 15
   - Reward: 20 XP, 12 gold
   - Special: "Sticky Splash" (15% proc, 2x damage, 10 SP)

3. **Imp** 😈 (Dark) - Levels 3-8
   - HP: 90 | ATK: 15 | DEF: 4 | SPD: 18 | SP: 20
   - Reward: 30 XP, 20 gold
   - Special: "Shadow Bolt" (15% proc, 2x damage, 15 SP)

4. **Flame Sprite** 🔥 (Fire) - Levels 3-8
   - HP: 85 | ATK: 16 | DEF: 3 | SPD: 20 | SP: 22
   - Reward: 28 XP, 18 gold
   - Special: "Fire Blast" (15% proc, 2x damage, 16 SP)

5. **Stone Elemental** ⛰️ (Nature) - Levels 5-12
   - HP: 120 | ATK: 18 | DEF: 8 | SPD: 10 | SP: 18
   - Reward: 40 XP, 30 gold
   - Special: "Boulder Crush" (15% proc, 2.5x damage, 18 SP)

6. **Ice Wraith** 🧊 (Water) - Levels 8-15
   - HP: 110 | ATK: 20 | DEF: 6 | SPD: 16 | SP: 25
   - Reward: 50 XP, 40 gold
   - Special: "Frost Nova" (15% proc, 2.5x damage, 20 SP)

7. **Shadow Demon** 👿 (Dark) - Levels 10-18
   - HP: 140 | ATK: 25 | DEF: 7 | SPD: 19 | SP: 28
   - Reward: 65 XP, 55 gold
   - Special: "Dark Pulse" (15% proc, 2.5x damage, 22 SP)

8. **Ancient Drake** 🐲 (Fire) - Levels 15-20
   - HP: 180 | ATK: 30 | DEF: 10 | SPD: 14 | SP: 30
   - Reward: 80 XP, 70 gold
   - Special: "Dragon Breath" (15% proc, 3x damage, 25 SP)

### Monster Level Scaling
```javascript
// Monster stats scale with player level
mobHP = baseHP + (playerLevel * 12)
mobATK = baseATK + (playerLevel * 2)
mobDEF = baseDEF + (playerLevel * 1)
mobSPD = baseSPD + (playerLevel * 0.8)
mobSP = baseSP + (playerLevel * 1.5)
```

### Monster Selection Algorithm
```javascript
// Select mob appropriate for player level
1. Filter mobs where: minLevel <= playerLevel <= maxLevel
2. Weight by difficulty (easier mobs = higher chance)
3. Random weighted selection
```

---

## 6. COMBAT MECHANICS & FORMULAS

### Type Effectiveness Chart
```
STRONG AGAINST (1.5x damage):
Fire    → Nature
Water   → Fire
Nature  → Water
Light   → Dark
Dark    → Light

WEAK AGAINST (0.67x damage):
Fire    → Water
Water   → Nature
Nature  → Fire
Light   → Light  (neutral)
Dark    → Dark   (neutral)
```

### Damage Calculation
```javascript
// Base Damage
baseDamage = (attacker.ATK * 0.8) + random(1, 10)

// Apply Defense
damageAfterDef = baseDamage - (defender.DEF * 0.5)
if (damageAfterDef < 1) damageAfterDef = 1  // Minimum 1 damage

// Apply Type Effectiveness
typeMultiplier = getTypeMultiplier(attackerType, defenderType)
finalDamage = Math.floor(damageAfterDef * typeMultiplier)

// Check for Dodge (based on speed difference)
dodgeChance = calculateDodgeChance(attacker.SPD, defender.SPD)
if (random(0, 1) < dodgeChance) {
  return { damage: 0, dodged: true, special: false }
}

// Apply Special Ability (if SP sufficient and proc succeeds)
if (attacker.currentSP >= attacker.specialAbility.spCost) {
  if (random(0, 1) < attacker.specialAbility.procRate) {
    // Calculate SP scaling bonus
    spBonus = (attacker.specialPower / 100) * 0.5
    specialMultiplier = attacker.specialAbility.damageMultiplier * (1 + spBonus)
    
    finalDamage = Math.floor(finalDamage * specialMultiplier)
    attacker.currentSP -= attacker.specialAbility.spCost
    specialTriggered = true
  }
}

return { damage: finalDamage, dodged: false, special: specialTriggered }
```

### Dodge Calculation
```javascript
// Based on speed difference
function calculateDodgeChance(attackerSpeed, defenderSpeed) {
  const speedDiff = defenderSpeed - attackerSpeed
  
  if (speedDiff <= 0) return 0  // No dodge if slower or equal
  
  // +2% dodge per 5 speed difference, max 20%
  const dodgeChance = Math.min((Math.floor(speedDiff / 5) * 0.02), 0.20)
  
  return dodgeChance
}

// Examples:
// SPD diff 5: 2% dodge
// SPD diff 10: 4% dodge
// SPD diff 25: 10% dodge
// SPD diff 50+: 20% dodge (capped)
```

### Double Attack Calculation
```javascript
// If speed difference >= 10, chance for bonus attack
function checkDoubleAttack(attackerSpeed, defenderSpeed) {
  const speedDiff = attackerSpeed - defenderSpeed
  
  if (speedDiff >= 10) {
    return random(0, 1) < 0.30  // 30% chance
  }
  
  return false
}

// If double attack triggers:
// - Attacker immediately attacks again (same turn)
// - Second attack can also proc specials/dodge
// - Displayed as "Quick Strike!" in combat log
```

### SP Regeneration (Per Turn)
```javascript
// Regenerate 10% of max SP each turn
regenAmount = Math.floor(combatant.specialPower * 0.10)
combatant.currentSP = Math.min(combatant.currentSP + regenAmount, combatant.specialPower)

// Example: SP 35 regens 3 per turn
// Example: SP 20 regens 2 per turn
// Means specials can be used multiple times in longer battles
```

### Combat Flow
```javascript
1. Initialize battle (hunter vs mob, both at max HP and max SP)
2. Determine turn order based on SPEED (higher speed attacks first)
3. Loop for max 12 turns:
   a. Check for double attack (if SPD diff >= 10, 30% chance)
   b. Attacker deals damage to defender
   c. Check for dodge (based on speed difference)
   d. Check if defender HP <= 0 (battle ends, attacker wins)
   e. Regenerate SP for both combatants (10% of max)
   f. Switch attacker/defender roles
   g. Update battle embed (every turn)
   h. Wait 10-15 seconds before next turn
4. If turn 12 reached:
   a. Compare HP percentages
   b. Higher HP% wins
   c. If tie → hunter wins (player-favored)
```

### Win Conditions
```javascript
// Primary: Reduce opponent HP to 0
if (opponent.HP <= 0) return "WIN"

// Secondary: After 12 turns, compare HP%
hunterHpPercent = (hunter.HP / hunter.maxHP) * 100
mobHpPercent = (mob.HP / mob.maxHP) * 100

if (hunterHpPercent > mobHpPercent) return "WIN"
else if (mobHpPercent > hunterHpPercent) return "LOSS"
else return "WIN"  // Tie = player wins
```

### Rewards Calculation
```javascript
// WIN
xpReward = mob.baseXpReward + (mob.level * 5)
goldReward = mob.baseGoldReward + (mob.level * 3)

// LOSS
xpReward = 10  // Consolation XP
goldReward = 5  // Consolation gold

// FLEE (see section 7)
xpReward = 0
goldReward = 0
```

---

## 7. HUNT/BATTLE SYSTEM

### Command: `/hunt`

#### Pre-Battle Phase (30 seconds)
```
Embed Title: "🎯 Hunt Preparation"
Description: "You are about to hunt a [Mob Name] (Level X)"

Hunter: [Name] (Level X)
HP: XXX | ATK: XX | DEF: XX | SPD: XX | SP: XX

Monster: [Name] (Level X)
HP: XXX | ATK: XX | DEF: XX | SPD: XX | SP: XX

Speed Advantage: [Hunter/Monster] attacks first!
Dodge Chance: [X%] (based on speed difference)

React to choose:
⚔️ START BATTLE
👟 FLEE (0 XP, 0 gold, 50% cooldown)
🎲 REROLL MOB (Cost: 50 gold)

Expires in 30 seconds...
```

**Reaction Handling:**
- **⚔️ START**: Proceed to battle phase
- **👟 FLEE**: 
  - No XP/gold rewards
  - Apply 50% of normal cooldown
  - Count toward daily hunt limit
  - End hunt immediately
- **🎲 REROLL** (one-time use):
  - Deduct 50 gold
  - Generate new random mob (same level range)
  - Refresh embed with new mob
  - Disable reroll button after use
  - Does NOT reset cooldowns

**Timeout (30s):**
- If no reaction → auto-start battle

#### Battle Phase (Auto-Combat)
```
Embed Title: "⚔️ Battle in Progress"
Description: "Turn X/12"

🐺 [Hunter Name] (Level X) - SPEED: XX
HP: ▰▰▰▰▱▱▱▱▱▱ 120/150 (80%)
SP: ▰▰▰▱▱ 18/25 (72%)

👹 [Mob Name] (Level X) - SPEED: XX
HP: ▰▰▰▰▰▱▱▱▱▱ 95/140 (68%)
SP: ▰▰▰▰▱ 15/20 (75%)

Combat Log (last 3 actions):
• [Hunter] QUICK STRIKE for 25 damage! ⚡ (Double attack!)
• [Mob] attacked for 18 damage!
• [Hunter] used FLAME BURST (SP-20) for 50 damage! 🔥💥
• [Mob] DODGED! 💨

Turn Order: [Hunter] → [Mob]
Next turn in 12 seconds...
```

**Battle Updates:**
- Edit same embed every 10-15 seconds
- Show turn counter (X/12)
- HP bars with Unicode blocks
- Last 3 combat actions
- Highlight special ability procs

**Battle End:**
```
Embed Title: "🎉 VICTORY!" or "💀 DEFEAT"
Description: "[Hunter] defeated [Mob]!" or "[Mob] defeated [Hunter]!"

Final Stats:
Hunter HP: XXX/XXX
Monster HP: 0/XXX

Rewards:
✨ +65 XP
💰 +45 Gold
🎯 Hunter leveled up! (Level 5 → 6)

Cooldown: 45 minutes
Hunts today: 3/10
```

### Battle Edge Cases

**Player Disconnects:**
- Battle continues in background
- Rewards saved to database
- Next command shows battle result

**Bot Restart During Battle:**
- Battle is lost (safety measure)
- Apply 50% cooldown
- No rewards given
- Log error for debugging

---

## 8. COOLDOWN & LIMIT SYSTEM

### Daily Hunt Limits
```javascript
// Normal Players
dailyHuntsMax = 10
resetTime = "00:00 UTC"

// New Players (first 24 hours)
if (isNewPlayer && Date.now() < newPlayerExpiresAt) {
  dailyHuntsMax = 20
}

// Reset Logic (runs via cron job every hour)
if (user.lastDailyReset < todayMidnightUTC) {
  user.dailyHuntsUsed = 0
  user.lastDailyReset = todayMidnightUTC
}
```

### Progressive Per-Hunter Cooldown
```javascript
// Base cooldown: 45 minutes
// Increases with consecutive hunts on same hunter

consecutiveHunts | cooldownMinutes
0                | 45
1                | 60
2                | 75
3+               | 90 (max)

// Cooldown resets when:
1. Player switches to different hunter
2. Player inactive for 6+ hours on that hunter
3. Daily reset occurs (00:00 UTC)
```

### Cooldown Reset Conditions
```javascript
// Switching Hunters
if (newActiveHunterId !== oldActiveHunterId) {
  oldHunter.consecutiveHunts = 0
}

// Inactivity (6 hours)
if (Date.now() - hunter.lastUsed > 6 * 60 * 60 * 1000) {
  hunter.consecutiveHunts = 0
}

// Daily Reset
// Handled by daily reset cron job
```

### Hunt Queue System
```javascript
// Only 1 queued hunt allowed per user
queuedHunt: {
  mobId: "mob_goblin",
  queuedAt: Date.now(),
  expiresAt: Date.now() + (30 * 60 * 1000),  // 30 min
  notificationSent: false
}

// Queue Processing (runs every minute)
1. Check if cooldown expired
2. If expired && !notificationSent:
   - Send DM: "Your hunt is ready! Use /hunt-start"
   - Set notificationSent = true
3. If expiresAt < now:
   - Delete queue
   - Notify: "Queued hunt expired"

// User Command: /hunt-start
- Check if queued hunt exists
- If expired: "Hunt expired, use /hunt again"
- If valid: Start battle with queued mob
- Clear queue after starting
```

---

## 9. ECONOMY SYSTEM

### Starting Resources
```javascript
gold: 100
hunters: [1 random hunter based on rarity distribution]
```

### Gold Sources
- Hunt wins: 15-70 gold (scales with mob level)
- Hunt losses: 5 gold (consolation)
- Daily login: 20 gold (future feature)

### Gold Sinks
- Reroll mob: 50 gold
- Hunter packs: 200-500 gold
- Starter reroll: 100 gold

### Shop System

#### Command: `/shop`
```
Embed Title: "🏪 Hunter Shop"

Available Packs:
1️⃣ **Basic Pack** - 200 gold
   - 1 random hunter (Common 70%, Rare 25%, Epic 5%)
   
2️⃣ **Premium Pack** - 500 gold
   - 1 random hunter (Common 50%, Rare 40%, Epic 10%)
   - Guaranteed Rare or better

3️⃣ **Starter Reroll** - 100 gold
   - Replace your first hunter
   - Unlimited uses

React with the number to purchase.
```

#### Command: `/shop buy [pack]`
```javascript
// Validation
if (user.gold < pack.cost) {
  return "❌ Insufficient gold!"
}

// Deduct gold
user.gold -= pack.cost

// Roll hunter
newHunter = rollHunter(pack.rarityWeights)

// Add to collection
user.hunters.push(newHunter)

// Notify
return `✨ You received: ${newHunter.emoji} ${newHunter.name} (${newHunter.rarity})`
```

### Gold Balance Targets
- Level 5 reachable in ~1-2 hours
- First shop purchase at ~2-3 hours
- Avoid gold inflation (cap rewards per level)

---

## 10. ONBOARDING & TUTORIAL

### First-Time User Flow

#### Step 1: Auto-Register
```javascript
// Triggered on any command if user doesn't exist
if (!userExists) {
  createUser({
    userId: interaction.user.id,
    username: interaction.user.username,
    level: 1,
    gold: 100,
    hunters: [rollStarterHunter()],  // 1 random hunter
    isNewPlayer: true,
    newPlayerExpiresAt: Date.now() + (24 * 60 * 60 * 1000),
    tutorialCompleted: false
  })
}
```

#### Step 2: Welcome Message
```
Embed Title: "🎮 Welcome to RPG Bot!"

You received your first hunter:
🐺 Forest Wolf (Common) - Level 1

Getting Started:
• Use `/hunt` to battle monsters
• Earn XP and gold from battles
• Level up your hunters
• Collect more hunters from `/shop`

New Player Bonus:
🎁 20 hunts per day (for 24 hours)
💰 100 starting gold

Use `/help` for full command list.
```

#### Step 3: First Hunt Tutorial
```javascript
// On first /hunt command
if (!user.tutorialCompleted) {
  showTutorial()
  user.tutorialCompleted = true
}

// Tutorial embed explains:
- Pre-battle reactions
- How combat works
- Rewards system
- Cooldowns
```

### Starter Hunter Distribution
```javascript
// Weighted random selection
const weights = {
  common: 0.70,   // 70%
  rare: 0.25,     // 25%
  epic: 0.05      // 5%
}

// Apply pity system for first hunter (optional)
// Guarantees at least Common quality
```

### Starter Reroll System
```javascript
// Command: /reroll-starter
// Cost: 100 gold
// Effect: Replace first hunter with new random roll
// Limit: Unlimited (gold sink)
// Note: Does NOT work on hunters from shop
```

---

## 11. COMMANDS REFERENCE

### Player Commands

#### `/hunt`
- **Description**: Start a hunt against a random monster
- **Cooldown**: Progressive (45-90 min per hunter)
- **Daily Limit**: 10 hunts (20 for new players)
- **Flow**: Pre-battle → Battle → Rewards
- **Aliases**: None

#### `/hunt-start`
- **Description**: Start a queued hunt
- **Requirement**: Must have active queue
- **Cooldown**: None (uses queued hunt's cooldown)

#### `/profile [@user]`
- **Description**: View player stats and hunters
- **Output**:
  ```
  👤 Player: Username#0000
  📊 Level: 5 (XP: 240/500)
  💰 Gold: 450
  
  Active Hunter:
  🐺 Forest Wolf (Level 6)
  HP: 190 | ATK: 33 | DEF: 17 | SPD: 24 | SP: 32
  Special: Pack Tactics (15 SP cost, 2x dmg)
  
  Collection: 3/10 hunters
  Hunts Today: 7/10
  Win Rate: 65% (13W / 7L)
  ```

#### `/hunters`
- **Description**: View all owned hunters
- **Output**: Paginated list with stats
- **Reactions**: ◀️ ▶️ for pagination

#### `/switch [hunter]`
- **Description**: Change active hunter
- **Cooldown**: 10 minutes (prevent spam switching)
- **Effect**: Resets consecutive hunt counter for old hunter

#### `/shop`
- **Description**: View available hunter packs
- **Output**: Shop embed with prices

#### `/shop buy [pack]`
- **Description**: Purchase a hunter pack
- **Validation**: Check gold balance
- **Effect**: Add random hunter, deduct gold

#### `/leaderboard [type]`
- **Description**: View top players
- **Types**: `level`, `gold`, `wins`
- **Output**: Top 10 players with stats

#### `/help`
- **Description**: Show all commands
- **Output**: Command list with descriptions

#### `/stats`
- **Description**: View personal statistics
- **Output**: Total hunts, wins, gold earned, etc.

### Admin Commands (Owner Only)

#### `/admin give-gold [user] [amount]`
- **Description**: Give gold to a player
- **Permission**: Bot owner only

#### `/admin give-hunter [user] [hunterId]`
- **Description**: Give specific hunter
- **Permission**: Bot owner only

#### `/admin reset-cooldown [user]`
- **Description**: Clear all cooldowns
- **Permission**: Bot owner only

#### `/admin set-level [user] [level]`
- **Description**: Set player level
- **Permission**: Bot owner only

---

## 12. LEADERBOARD SYSTEM

### Leaderboard Types

#### Level Leaderboard (`/leaderboard level`)
```
🏆 TOP PLAYERS BY LEVEL

1. 👑 Username1#0001 - Level 18
2. 🥈 Username2#0002 - Level 16
3. 🥉 Username3#0003 - Level 15
4. Username4#0004 - Level 14
5. Username5#0005 - Level 13
...
10. Username10#0010 - Level 10

Your Rank: #23 (Level 8)
```

#### Gold Leaderboard (`/leaderboard gold`)
```
💰 TOP PLAYERS BY GOLD

1. 👑 Username1#0001 - 5,420 gold
2. 🥈 Username2#0002 - 4,890 gold
3. 🥉 Username3#0003 - 4,210 gold
...
```

#### Wins Leaderboard (`/leaderboard wins`)
```
⚔️ TOP PLAYERS BY WINS

1. 👑 Username1#0001 - 142 wins
2. 🥈 Username2#0002 - 128 wins
3. 🥉 Username3#0003 - 115 wins
...
```

### Leaderboard Features
- **Display**: Top 10 players
- **Personal Rank**: Show user's position even if not in top 10
- **Update Frequency**: Real-time (query on command)
- **Cache**: Optional 5-minute cache for performance
- **Pagination**: Future feature (top 25, 50, etc.)

### Database Queries
```javascript
// Level Leaderboard
db.users.find().sort({ level: -1, xp: -1 }).limit(10)

// Gold Leaderboard
db.users.find().sort({ gold: -1 }).limit(10)

// Wins Leaderboard
db.users.find().sort({ totalWinsAllTime: -1 }).limit(10)

// User's Rank
db.users.countDocuments({ level: { $gt: userLevel } }) + 1
```

---

## 13. ANTI-SPAM & SECURITY

### Abuse Prevention

#### Hunt Spam Detection
```javascript
// Sliding window: track attempts in last hour
huntAttempts: [{
  timestamp: Date
}]

// On each /hunt attempt:
1. Remove attempts older than 1 hour
2. Count remaining attempts
3. If count > 15 in 1 hour:
   - Apply soft ban for 1 hour
   - Send warning message
   - Log incident
```

#### Soft Ban System
```javascript
// Set soft ban
user.softBanUntil = Date.now() + (60 * 60 * 1000)  // 1 hour

// Check on each command
if (user.softBanUntil && Date.now() < user.softBanUntil) {
  const minutesLeft = Math.ceil((user.softBanUntil - Date.now()) / 60000)
  return `⛔ You are temporarily banned for ${minutesLeft} minutes due to spam.`
}
```

#### Rate Limiting
```javascript
// Discord.js built-in rate limiting
// 3 commands per 3 seconds per user
// Automatically handled by library
```

#### Hunter Switch Cooldown
```javascript
// Prevent rapid switching to abuse cooldown resets
lastSwitchTime = hunter.lastSwitched

if (Date.now() - lastSwitchTime < 10 * 60 * 1000) {
  const minutesLeft = Math.ceil((lastSwitchTime + 600000 - Date.now()) / 60000)
  return `⏳ You can switch hunters again in ${minutesLeft} minutes.`
}
```

### Input Validation

#### User Input Sanitization
```javascript
// All commands validate:
1. User exists in database
2. Parameters are correct type
3. No SQL injection attempts
4. No command injection
5. Discord ID format validation
```

#### Database Security
```javascript
// Use Mongoose schemas for validation
// Never use raw queries with user input
// Always use parameterized queries
// Sanitize ALL user-provided data
```

### Security Best Practices

#### Environment Variables
```javascript
// NEVER commit .env file
// Use .env.example for documentation
// Rotate tokens if leaked
// Use different tokens for dev/prod
```

#### Error Messages
```javascript
// Never expose internal errors to users
try {
  // risky operation
} catch (error) {
  console.error(error)  // Log full error
  return "❌ An error occurred. Please try again later."  // Generic message
}
```

#### Discord Permissions
```javascript
// Minimum required permissions only
// No admin permissions
// No message content access (unless needed)
// Use slash commands (more secure than prefix)
```

---

## 14. ERROR HANDLING & LOGGING

### Winston Logger Setup
```javascript
const winston = require('winston')

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
})
```

### Error Categories

#### Database Errors
```javascript
try {
  await user.save()
} catch (error) {
  logger.error('Database save failed', {
    userId: user.userId,
    error: error.message,
    stack: error.stack
  })
  return interaction.reply({
    content: '❌ Failed to save data. Please try again.',
    ephemeral: true
  })
}
```

#### Discord API Errors
```javascript
try {
  await interaction.reply(embed)
} catch (error) {
  if (error.code === 10062) {
    logger.warn('Unknown interaction', { interactionId: interaction.id })
  } else {
    logger.error('Discord API error', { error: error.message })
  }
}
```

#### Battle Errors
```javascript
// If battle crashes mid-fight
try {
  runBattle(hunter, mob)
} catch (error) {
  logger.error('Battle crashed', {
    userId: user.userId,
    hunterId: hunter.hunterId,
    mobId: mob.mobId,
    error: error.stack
  })
  
  // Apply 50% cooldown penalty
  // No rewards given
  // Save partial progress
}
```

### Logging Best Practices
```javascript
// Log levels:
// error: Critical failures
// warn: Non-critical issues
// info: Important events (user registered, hunt completed)
// debug: Development debugging

// Examples:
logger.info('User registered', { userId, username })
logger.info('Hunt completed', { userId, result: 'win', xpGained, goldGained })
logger.warn('Queue expired', { userId, mobId })
logger.error('MongoDB connection lost', { error })
```

### Health Checks
```javascript
// Every 5 minutes, log:
- Active users count
- Database connection status
- Average response time
- Error rate (last hour)
- Memory usage
```

---

## 15. TESTING REQUIREMENTS

### Unit Tests (Jest)

#### Combat Formulas
```javascript
describe('Combat System', () => {
  test('calculates damage correctly', () => {
    const result = calculateDamage(hunter, mob)
    expect(result.damage).toBeGreaterThan(0)
  })
  
  test('applies type effectiveness', () => {
    const fireVsNature = calculateDamage(fireHunter, natureMob)
    const fireVsWater = calculateDamage(fireHunter, waterMob)
    expect(fireVsNature.damage).toBeGreaterThan(fireVsWater.damage)
  })
  
  test('special ability procs at 20% rate', () => {
    const results = []
    for (let i = 0; i < 1000; i++) {
      results.push(calculateDamage(hunter, mob).special)
    }
    const procRate = results.filter(Boolean).length / 1000
    expect(procRate).toBeCloseTo(0.20, 1)  // ±10%
  })
})
```

#### Cooldown System
```javascript
describe('Cooldown System', () => {
  test('increases cooldown on consecutive hunts', () => {
    expect(getCooldown(0)).toBe(45)
    expect(getCooldown(1)).toBe(60)
    expect(getCooldown(2)).toBe(75)
    expect(getCooldown(3)).toBe(90)
  })
  
  test('resets cooldown on hunter switch', () => {
    user.switchHunter(newHunter)
    expect(oldHunter.consecutiveHunts).toBe(0)
  })
})
```

#### Economy
```javascript
describe('Shop System', () => {
  test('prevents purchase with insufficient gold', async () => {
    user.gold = 50
    const result = await buyPack('basic')
    expect(result.success).toBe(false)
  })
  
  test('deducts gold on successful purchase', async () => {
    user.gold = 500
    await buyPack('basic')
    expect(user.gold).toBe(300)
  })
})
```

### Integration Tests

#### Full Hunt Flow
```javascript
test('complete hunt flow', async () => {
  // 1. Start hunt
  const hunt = await startHunt(user)
  expect(hunt.status).toBe('pre-battle')
  
  // 2. React to start battle
  await hunt.startBattle()
  expect(hunt.status).toBe('in-progress')
  
  // 3. Wait for battle to complete
  await hunt.waitForCompletion()
  expect(hunt.status).toBe('completed')
  
  // 4. Check rewards applied
  expect(user.xp).toBeGreaterThan(initialXP)
  expect(user.gold).toBeGreaterThan(initialGold)
})
```

### Load Testing

#### Concurrent Hunts
```javascript
// Test 50+ users hunting simultaneously
test('handles concurrent hunts', async () => {
  const users = Array(50).fill().map((_, i) => createTestUser(i))
  
  const hunts = await Promise.all(
    users.map(u => startHunt(u))
  )
  
  expect(hunts.every(h => h.status === 'completed')).toBe(true)
})
```

### Manual Testing Checklist
- [ ] First-time user flow (registration → first hunt → rewards)
- [ ] Cooldown progression (4 consecutive hunts on same hunter)
- [ ] Daily limit enforcement (attempt 11th hunt)
- [ ] Hunter switch resets cooldown
- [ ] Queue system (queue hunt, wait, start)
- [ ] Shop purchases (all pack types)
- [ ] Leaderboards update correctly
- [ ] Soft ban triggers at 15 attempts/hour
- [ ] Battle flee works correctly
- [ ] Reroll mob works (50g deducted, new mob)
- [ ] Type effectiveness visible in damage
- [ ] Special abilities proc visibly
- [ ] Level up works (XP → level, stats increase)
- [ ] Embed updates every 10-15s during battle
- [ ] Win/loss conditions trigger correctly
- [ ] Error messages user-friendly (no stack traces)

---

## 16. DEPLOYMENT CHECKLIST

### Pre-Deployment

#### Code Review
- [ ] All console.logs removed or replaced with logger
- [ ] No hardcoded tokens/secrets
- [ ] Error handling on all async operations
- [ ] Input validation on all commands
- [ ] Rate limiting configured
- [ ] MongoDB indexes created

#### Environment Setup
- [ ] .env file configured
- [ ] MongoDB URI correct (production database)
- [ ] Discord bot token valid
- [ ] Node.js 18+ installed
- [ ] PM2 or similar process manager ready

#### Database Preparation
- [ ] MongoDB Atlas cluster created (or local MongoDB running)
- [ ] Database user with correct permissions
- [ ] Indexes created for performance
- [ ] Seed data loaded (hunter/monster templates)
- [ ] Backup strategy configured

### Deployment Steps

#### 1. Server Setup
```bash
# Install Node.js 18+
# Install PM2 globally
npm install -g pm2

# Clone repository
git clone <repo-url>
cd discord-rpg-bot

# Install dependencies
npm install --production
```

#### 2. Environment Configuration
```bash
# Create .env file
cp .env.example .env
nano .env  # Edit with production values
```

#### 3. Database Migration
```bash
# Run seed script to populate templates
node scripts/seedDatabase.js
```

#### 4. Start Bot
```bash
# Using PM2
pm2 start index.js --name "rpg-bot"
pm2 save
pm2 startup  # Enable auto-restart on reboot

# Check status
pm2 status
pm2 logs rpg-bot
```

#### 5. Discord Bot Setup
- [ ] Invite bot to test server
- [ ] Verify slash commands registered
- [ ] Test basic commands (/hunt, /profile, /shop)
- [ ] Check error logs

### Post-Deployment

#### Monitoring
```bash
# Set up monitoring
pm2 install pm2-logrotate  # Rotate logs
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7

# Monitor resources
pm2 monit
```

#### Health Checks
- [ ] Bot online in Discord
- [ ] Database connection stable
- [ ] Commands responding within 2s
- [ ] No memory leaks (stable RAM usage)
- [ ] Error rate < 1%

#### Backup Strategy
```bash
# Daily MongoDB backups
0 2 * * * mongodump --uri="$MONGODB_URI" --out=/backups/$(date +\%Y-\%m-\%d)

# Keep last 7 days
find /backups -type d -mtime +7 -exec rm -rf {} \;
```

---

## 17. CLAN TESTING GOALS

### Performance Targets
- ✅ Bot responds to commands within 2 seconds
- ✅ Battle embeds update every 10-15 seconds (no lag)
- ✅ Handle 50+ concurrent users without crashes
- ✅ Database queries under 100ms
- ✅ Memory usage stable (no leaks)

### Balance Testing
- ✅ ~60% win rate for equal-level battles
- ✅ Level 5 reachable in 1-2 hours of active play
- ✅ Type effectiveness clearly noticeable (30%+ damage difference)
- ✅ Special abilities feel impactful (2x damage)
- ✅ Gold economy balanced (not too easy/hard to buy packs)
- ✅ Cooldowns feel fair (not too restrictive/generous)

### UX Validation
- ✅ New players understand system within 5 minutes
- ✅ Commands are intuitive (no confusion)
- ✅ Embeds are readable and informative
- ✅ Error messages helpful (not cryptic)
- ✅ Battle flow engaging (not boring/too fast)
- ✅ Progression feels rewarding

### Anti-Spam Effectiveness
- ✅ Progressive cooldowns prevent spam
- ✅ Daily limits respected
- ✅ Soft bans trigger correctly (15 attempts/hour)
- ✅ No exploits to bypass cooldowns

### Feedback Collection
During clan test, gather feedback on:
1. Is combat too fast/slow?
2. Are cooldowns too harsh/lenient?
3. Is gold economy balanced?
4. Are hunters interesting/diverse enough?
5. Are embeds clear and readable?
6. Any bugs or crashes?
7. What features do you want most?

### Success Criteria
**MVP passes clan test if:**
- ✅ 0 critical bugs (crashes, data loss)
- ✅ < 5 minor bugs (cosmetic, edge cases)
- ✅ 80%+ positive feedback on core loop
- ✅ 60%+ players reach level 5 in 2 hours
- ✅ No major exploits found

---

## APPENDIX: QUICK REFERENCE

### File Structure
```
discord-rpg-bot/
├── index.js                 # Bot entry point
├── package.json             # Dependencies
├── .env                     # Environment variables (DO NOT COMMIT)
├── .env.example             # Template for .env
├── config/
│   └── database.js          # MongoDB connection
├── models/
│   ├── User.js              # User schema
│   ├── Hunter.js            # Hunter template schema
│   └── Monster.js           # Monster template schema
├── commands/
│   ├── hunt.js              # /hunt command
│   ├── profile.js           # /profile command
│   ├── shop.js              # /shop commands
│   ├── leaderboard.js       # /leaderboard command
│   └── help.js              # /help command
├── services/
│   ├── battleService.js     # Combat logic
│   ├── cooldownService.js   # Cooldown management
│   ├── rewardService.js     # XP/gold calculations
│   └── queueService.js      # Hunt queue system
├── utils/
│   ├── logger.js            # Winston logger
│   ├── embedBuilder.js      # Discord embed templates
│   └── validators.js        # Input validation
├── scripts/
│   └── seedDatabase.js      # Populate templates
└── tests/
    ├── combat.test.js
    ├── cooldown.test.js
    └── economy.test.js
```

### Environment Variables
```env
DISCORD_TOKEN=your_bot_token_here
MONGODB_URI=mongodb://localhost:27017/discord-rpg
NODE_ENV=production
LOG_LEVEL=info
BOT_OWNER_ID=your_discord_id
```

### Key Formulas Quick Reference
```javascript
// XP to level up
xpRequired = currentLevel * 100

// Damage calculation
damage = (ATK * 0.8) + random(1,10) - (DEF * 0.5)
damage = damage * typeMultiplier
if (special && SP >= cost) {
  spBonus = (specialPower / 100) * 0.5
  damage *= abilityMultiplier * (1 + spBonus)
  currentSP -= abilityCost
}

// Dodge chance
dodgeChance = Math.min((speedDiff / 5) * 0.02, 0.20)  // Max 20%

// Double attack
if (speedDiff >= 10) doubleAttackChance = 0.30  // 30%

// SP regeneration per turn
spRegen = Math.floor(maxSP * 0.10)  // 10% per turn

// Type effectiveness
strongAgainst: 1.5x
weakAgainst: 0.67x
neutral: 1.0x

// Cooldowns
consecutive 0: 45 min
consecutive 1: 60 min
consecutive 2: 75 min
consecutive 3+: 90 min

// Monster scaling
mobHP = baseHP + (playerLevel * 12)
mobATK = baseATK + (playerLevel * 2)
mobDEF = baseDEF + (playerLevel * 1)
mobSPD = baseSPD + (playerLevel * 0.8)
mobSP = baseSP + (playerLevel * 1.5)
```

---

## CHANGELOG

### v1.2.0 - Production-Ready Build (Current)
**ADDED:**
- **Speed (SPD) stat** - Determines turn order, dodge chance, and double attack
- **Special Power (SP) stat** - Resource for abilities, regenerates 10% per turn
- **Dodge system** - Speed-based evasion (max 20% at 50+ speed difference)
- **Double attack mechanic** - 30% chance if 10+ speed advantage
- **SP scaling** - Special abilities scale with Special Power stat (+50% bonus at max)
- **SP regeneration** - 10% max SP restored each turn
- **Dynamic turn order** - Based on speed instead of random
- **Enhanced combat log** - Shows dodges, double attacks, SP costs
- Complete database schema with all required fields
- Detailed combat formulas with type effectiveness
- Pre-battle reaction system (START/FLEE/REROLL)
- Hunter switch cooldown (10 min anti-spam)
- Complete testing requirements (unit/integration/load)
- Deployment checklist with PM2 setup
- Error handling & logging with Winston
- Security best practices
- File structure specification
- Leaderboard system (3 types)
- Queue notification system (DM when ready)
- Admin commands for testing

**FIXED:**
- Battle reaction timing (now in pre-battle phase)
- Flee reward imbalance (0 XP/gold, 50% cooldown)
- Daily reset edge cases (counts day hunt started)
- Missing combat mechanics documentation
- Database schema completeness
- Queue expiry handling
- Cooldown reset race conditions
- Turn order now deterministic (speed-based, not random)

**CHANGED:**
- Reroll is pre-battle (not mid-battle)
- Hunter switch now has 10-min cooldown
- Battle embed updates clarified (10-15s intervals)
- Error messages user-friendly (no stack traces)
- **All hunters now have Speed and Special Power stats**
- **Special abilities now cost SP and scale with Special Power**
- **Combat is more strategic with dodge/double attack mechanics**

### v1.1.0 - Clan Test (Previous)
- Real-time auto-updating battle embeds
- Progressive per-hunter cooldown system
- Global daily hunt limits
- New player grace period
- Starter rarity system + pity
- Battle flee & reroll reactions
- Anti-spam & onboarding improvements

### v1.0.0 - Original MVP
- Core dungeon combat
- 10 hunters / 8 mobs
- Type effectiveness
- Special ability system
- Shop & economy
- Leaderboards

---

## END OF SPECIFICATION

**This document is now COMPLETE and PRODUCTION-READY.**

All systems, formulas, schemas, and workflows are fully specified.
Ready for implementation with Antigravity AI coding tools.

**Next Steps:**
1. Save this file as `DISCORD_RPG_BOT_SPEC_v1.2.0.md`
2. Place in your project root or `.agent/` folder
3. Use with Antigravity skills: `@discord-bot-architect`, `@test-driven-development`
4. Build, test, deploy!

**Questions or Clarifications:**
If Antigravity needs any clarification during development, refer to this spec first.
All edge cases, formulas, and systems are documented above.

**Good luck with your clan test! 🎮🚀**