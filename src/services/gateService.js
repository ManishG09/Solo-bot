const CONSTANTS = require('../utils/constants');
const cacheService = require('./cacheService');

/**
 * Gate Service
 * Handles dungeon crawl logic, mob scaling, and dramatic moments.
 */

// Rank Configurations
const GATE_CONFIG = {
    E: { floors: 5, xpPerFloor: 25, goldPerFloor: 20, scaling: 0.15 },
    D: { floors: 10, xpPerFloor: 50, goldPerFloor: 40, scaling: 0.12 },
    C: { floors: 15, xpPerFloor: 100, goldPerFloor: 80, scaling: 0.10 },
    B: { floors: 20, xpPerFloor: 200, goldPerFloor: 150, scaling: 0.08 },
    A: { floors: 25, xpPerFloor: 400, goldPerFloor: 300, scaling: 0.06 },
    S: { floors: 30, xpPerFloor: 800, goldPerFloor: 600, scaling: 0.05 }
};

// Dramatic Lines DB
const DRAMATIC_LINES = {
    ENTRY: [
        "You dare encroach on my territory?",
        "Fresh meat has arrived...",
        "Leave now, or perish.",
        "Your presence offends me.",
        "I smell... fear."
    ],
    HIT_HARD: [ // When mob takes > 30% HP dmg
        "Agh! Annoying insect!",
        "That... actually hurt.",
        "You will pay for that!",
        "Is that all you have?",
        "My shell... cracked?"
    ],
    SPECIAL: [ // When mob uses special
        "WITNESS TRUE POWER!",
        "BURN TO ASHES!",
        "CRUSH!",
        "Despair awaits you!",
        "You cannot dodge this!"
    ],
    DEATH: [
        "The darkness... takes me...",
        "Impossible... I am... supreme...",
        "My master... will avenge...",
        "Guh... strong...",
        "Fade... to... black..."
    ]
};

const getGateConfig = (rank) => {
    return GATE_CONFIG[rank] || GATE_CONFIG['E'];
};

const statCalculator = require('../utils/statCalculator');

const mapMobSkillToAbility = (skill = null) => {
    if (!skill) {
        return { name: 'Basic Strike', description: 'A basic attack.', type: 'single_damage', value: 120, spCost: 100 };
    }

    const type = (skill.type || '').toUpperCase();
    if (type === 'BURST') {
        return {
            name: skill.name || 'Burst',
            description: 'A heavy attack.',
            type: 'single_damage',
            value: Math.floor((skill.multiplier || 2.0) * 100),
            spCost: 100
        };
    }

    if (type === 'SELF_BUFF') {
        return {
            name: skill.name || 'Guard',
            description: 'Braces for impact.',
            type: 'self_buff',
            value: (skill.effect && skill.effect.damageReductionPercent) ? skill.effect.damageReductionPercent : 10,
            duration: (skill.effect && skill.effect.duration) ? skill.effect.duration : 6,
            spCost: 100,
            effect: skill.effect || null
        };
    }

    if (type === 'DEBUFF') {
        return {
            name: skill.name || 'Hex',
            description: 'Weakens the target.',
            type: 'debuff',
            value: 10,
            duration: (skill.effect && skill.effect.duration) ? skill.effect.duration : 6,
            spCost: 100,
            effect: skill.effect || null
        };
    }

    if (type === 'DOT') {
        return {
            name: skill.name || 'Venom',
            description: 'Applies a damage over time effect.',
            type: 'dot',
            value: (skill.effect && skill.effect.dotPercentPerSecond) ? skill.effect.dotPercentPerSecond : 4,
            duration: (skill.effect && skill.effect.duration) ? skill.effect.duration : 6,
            spCost: 100,
            effect: skill.effect || null
        };
    }

    return { name: skill.name || 'Basic Strike', description: 'A basic attack.', type: 'single_damage', value: 120, spCost: 100 };
};

/**
 * Generate a mob for a specific floor with scaling
 */
const generateGateEncounter = async (rank, floor, gateId, hunterStats, options = {}) => {
    // 1. Get Base Data (mob list)
    const mobs = await cacheService.getAllMonsters();
    if (!mobs || mobs.length === 0) throw new Error('No mobs available for gates');
    const template = mobs[Math.floor(Math.random() * mobs.length)];

    const config = getGateConfig(rank);

    // 2. Determine Mob Identity (no named elites)
    const mobName = template.name;
    const mobEmoji = template.emoji || '';

    // 3. DYNAMIC SCALING (v1.5)
    // Floor scaling factor (5% per floor)
    const floorScale = 1 + ((floor - 1) * config.scaling);

    // Relative Power Multiplier
    // Gates scale from hunter stats by floor and rank
    let relativeMult = 0.65;

    // Apply difficulty modifiers based on Rank? (Optional, scaling already handles it)
    const finalScale = relativeMult * floorScale;

    const scaledStats = statCalculator.calculateRelativeStats(template, hunterStats, finalScale);
    const riskLevel = options.riskLevel || 0;
    const floorType = options.floorType || 'NORMAL';
    const aggressionMod = 1 + (riskLevel * 0.05) + (floorType === 'ELITE' ? 0.10 : 0) + (floorType === 'OMINOUS' ? 0.05 : 0);

    const mob = {
        name: mobName,
        emoji: mobEmoji,
        type: template.type,
        level: floor,
        maxHp: scaledStats.maxHp,
        attack: Math.floor(scaledStats.attack * aggressionMod),
        defense: scaledStats.defense,
        speed: Math.floor(scaledStats.speed * aggressionMod),
        specialPower: scaledStats.specialPower,
        useStatsAsIs: true,
        specialAbility: mapMobSkillToAbility(template.skill),
        isBoss: false,
        xpReward: Math.floor(config.xpPerFloor * floorScale * (1 + riskLevel * 0.05)),
        goldReward: Math.floor(config.goldPerFloor * floorScale * (1 + riskLevel * 0.05))
    };

    mob.currentHp = mob.maxHp;
    return mob;
};

const getDramaticLine = (context) => {
    const lines = DRAMATIC_LINES[context];
    if (!lines) return "...";
    return lines[Math.floor(Math.random() * lines.length)];
};

const GateRun = require('../models/GateRun');

// ... (Existing functions: getGateConfig, generateGateEncounter, getDramaticLine)

/**
 * 4. Create New Gate Run
 */
const createRun = async (userId, gateId, rank, maxFloors, startHp, maxHp) => {
    // Check if active run exists, if so, fail or return it?
    // Optimization: Assume Controller checks this or we auto-fail old ones.

    const run = new GateRun({
        userId,
        gateId,
        rank,
        currentFloor: 1,
        maxFloors,
        totalFloors: maxFloors,
        currentHp: startHp,
        maxHp: maxHp,
        accumulatedRewards: { xp: 0, gold: 0, items: [], essence: 0 },
        bankedRewards: { xp: 0, gold: 0, items: [], essence: 0 },
        riskLevel: 0,
        corruptionLevel: 0,
        adrenalineActive: false,
        status: 'ACTIVE'
    });

    await run.save();
    return run;
};

/**
 * 5. Update Run Post-Battle
 */
const updateRunProgress = async (runId, hp, newRewards, isClear) => {
    const update = {
        currentHp: hp,
        $inc: {
            'accumulatedRewards.xp': newRewards.xp,
            'accumulatedRewards.gold': newRewards.gold,
            'accumulatedRewards.essence': newRewards.essence || 0,
            'bankedRewards.xp': newRewards.xp,
            'bankedRewards.gold': newRewards.gold,
            'bankedRewards.essence': newRewards.essence || 0
        }
    };

    if (newRewards.items && newRewards.items.length > 0) {
        update.$push = {
            'accumulatedRewards.items': { $each: newRewards.items },
            'bankedRewards.items': { $each: newRewards.items }
        };
    }

    // Create new object purely for floor increment logic to avoid conflicts if needed
    // But Mongoose handles $inc well.
    if (isClear) {
        update.status = 'COMPLETED';
    }

    return await GateRun.findByIdAndUpdate(runId, update, { new: true });
};

/**
 * 6. Floor Type Roll (RNG)
 */
const rollFloorType = () => {
    const roll = Math.random();
    if (roll < 0.60) return 'NORMAL';
    if (roll < 0.80) return 'EVENT';
    if (roll < 0.95) return 'ELITE';
    return 'OMINOUS';
};

/**
 * 7. Dungeon Events (RNG)
 */
const rollDungeonEvent = () => {
    const events = ['FOUNTAIN', 'CHEST', 'TRAP'];
    // Weights: Fountain (40%), Chest (40%), Trap (20%)
    const subRoll = Math.random();
    if (subRoll < 0.4) return 'FOUNTAIN';
    if (subRoll < 0.8) return 'CHEST';
    return 'TRAP';
};

const resolveEvent = async (run, eventType) => {
    let result = { text: '', hpChange: 0, reward: null };

    if (eventType === 'FOUNTAIN') {
        // Heal 50 HP (Flat) with corruption penalty
        const corruptionPenalty = Math.min(0.5, (run.corruptionLevel || 0) * 0.05);
        const amount = Math.max(5, Math.floor(50 * (1 - corruptionPenalty)));
        const oldHp = run.currentHp;
        run.currentHp = Math.min(run.maxHp, run.currentHp + amount);
        result.text = `⛲ **Fountain of Life!** You drink the glowing water.\n**HP Recovered:** +${amount} (${oldHp} -> ${run.currentHp})`;
        result.hpChange = amount;
        run.corruptionLevel = (run.corruptionLevel || 0) + 1;
        await run.save();
    } else if (eventType === 'CHEST') {
        // Bonus Gold
        const amount = 50;
        run.accumulatedRewards.gold += amount;
        run.bankedRewards.gold += amount;
        result.text = `📦 **Hidden Chest!** You found a stash of gold.\n**+${amount} Gold** banked.`;
        result.reward = { gold: amount };
        await run.save();
    } else if (eventType === 'TRAP') {
        const dmg = Math.floor(run.maxHp * 0.05);
        run.currentHp = Math.max(1, run.currentHp - dmg);
        result.text = `💀 **Spike Trap!** You failed to spot the trigger.\n**Damage Taken:** -${dmg} HP`;
        result.hpChange = -dmg;
        await run.save();
    }

    return result;
};

module.exports = {
    getGateConfig,
    generateGateEncounter,
    getDramaticLine,
    createRun,
    updateRunProgress,
    rollFloorType,
    rollDungeonEvent,
    resolveEvent
};
