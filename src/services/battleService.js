const SystemUI = require('./systemUI');
const CONSTANTS = require('../utils/constants');
const skillService = require('./skillService');
const cacheService = require('./cacheService');
const statCalculator = require('../utils/statCalculator');
const gateService = require('./gateService'); // Import Gate Service

/**
 * Battle Service
 * Implements advanced turn-based combat mechanics.
 */

// --- Helper: Type Effectiveness ---
const getTypeMultiplier = (attackerType, defenderType) => {
    const chart = CONSTANTS.TYPE_CHART;

    if (chart[attackerType] && chart[attackerType][defenderType]) {
        return chart[attackerType][defenderType];
    }
    // Mutual Light/Dark 1.5x
    if ((attackerType === 'Light' && defenderType === 'Dark') ||
        (attackerType === 'Dark' && defenderType === 'Light')) {
        return 1.5;
    }
    return 1.0;
};

// --- Helper: Status Effects Config (v1.2) ---
const STATUS_EFFECTS = {
    BURN: {
        damagePerTurn: (attacker) => Math.floor(attacker.attack * 0.05),
        duration: 3,
        icon: '[BURN]',
        description: 'Burning'
    },
    SLOW: {
        spdReduction: 0.3,
        duration: 2,
        icon: '[SLOW]',
        description: 'Slowed'
    },
    POISON: {
        damagePerTurn: (target) => Math.floor(target.maxHp * 0.03),
        duration: 3,
        icon: '[POISON]',
        description: 'Poisoned'
    },
    BLIND: {
        critReduction: 0.5,
        accuracyReduction: 0.25,
        dodgeGrant: 0.15,
        duration: 2,
        icon: '[BLIND]',
        description: 'Blinded'
    },
    CURSE: {
        defReduction: 0.2,
        duration: 3,
        icon: '[CURSE]',
        description: 'Cursed'
    },
    STUN: {
        skipTurn: true,
        duration: 1,
        icon: '[STUN]',
        description: 'Stunned'
    }
};

// --- Helper: Status Icons ---
const getStatusIcon = (type) => {
    const map = {
        'poison': '[POISON]',
        'bleed': '[BLEED]',
        'burn': '[BURN]',
        'regen': '[REGEN]',
        'stun': '[STUN]',
        'atk_boost': '[ATK+]',
        'def_boost': '[DEF+]',
        'speed_boost': '[SPD+]',
        'def_break': '[DEF-]',
        'frozen': '[FROZEN]',
        'taunt': '[TAUNT]'
    };
    return map[type] || '[STATUS]';
};

/**
 * Helper: Get Effective Stat (applying debuffs and status effects)
 */
const getEffectiveStat = (combatant, stat) => {
    // Handle shorthands
    const key = (stat === 'atk' ? 'attack' : (stat === 'def' ? 'defense' : stat));
    let value = combatant[key] || 0;

    // 1. Add Buffs (Legacy/Generic system)
    const buff = (combatant.activeBuffs || []).find(b => b.stat === key || b.stat === stat);
    if (buff) value *= (1 + buff.value / 100);

    // 2. Subtract Debuffs (Legacy/Generic system)
    const debuff = (combatant.activeDebuffs || []).find(d => d.stat === key || d.stat === stat);
    if (debuff) value *= (1 - debuff.value / 100);

    // 3. New Status Effects (v1.2)
    if (key === 'speed') {
        const slow = (combatant.statusEffects || []).find(s => s.type === 'SLOW');
        if (slow) value *= (1 - (STATUS_EFFECTS.SLOW.spdReduction || 0.3));
    }

    if (key === 'defense') {
        const curse = (combatant.statusEffects || []).find(s => s.type === 'CURSE');
        if (curse) value *= (1 - (STATUS_EFFECTS.CURSE.defReduction || 0.2));
    }

    return Math.floor(value);
};

/**
 * 1. Initialize Battle
 * Sets up the battle state, applies passives, and prepares combatants.
 */
const initializeBattle = async (hunter, enemies, shadowSquad = [], itemBonuses = null, options = {}) => {
    // Equipped skill is optional; battles can proceed with basic attacks only

    // Fetch hunter template to get imageUrl
    const hunterTemplate = await cacheService.getHunterById(hunter.hunterId);
    if (hunterTemplate && hunterTemplate.imageUrl) {
        hunter.imageUrl = hunterTemplate.imageUrl;
    }

    const battleState = {
        turn: 0,
        maxTurns: 20,
        turnLog: [], // For detailed turn-by-turn replay
        combatLog: [], // Text-based summary
        winner: null,
        shadows: shadowSquad, // Store for assist checks
        originalHunter: hunter, // Store original hunter data for equipped skill access
        currentSkillPositionIndex: 0,
        skillPositionCount: 1,

        // Pass hunter.currentHp explicitly if it exists (for Dungeon Runs), otherwise it defaults to max in prepareCombatant
        player: prepareCombatant(hunter, 'hunter', 'player', shadowSquad, 'NORMAL', itemBonuses),
        enemies: enemies.map((e, i) => prepareCombatant(e, 'mob', `enemy_${i}`))
    };

    // Override HP if provided (Persistence Logic)
    // Priority: Options > Explicit Property
    if (options.initialHp !== undefined && options.initialHp !== null) {
        battleState.player.currentHp = Math.min(options.initialHp, battleState.player.maxHp);
        console.log(`[Battle] Player HP Overridden to: ${battleState.player.currentHp} / ${battleState.player.maxHp}`);
    } else if (hunter.currentHp !== undefined && hunter.currentHp < battleState.player.maxHp) {
        battleState.player.currentHp = hunter.currentHp;
    }

    // Apply Passives at start
    applyPassiveEffects(battleState.player);
    battleState.enemies.forEach(e => applyPassiveEffects(e));

    // DRAMATIC ENTRY LINE (Boss/Mob speaks first)
    if (battleState.enemies.length > 0) {
        const leader = battleState.enemies[0];
        const line = gateService.getDramaticLine('ENTRY');
        battleState.combatLog.push(`[ENEMY] **${leader.name}**: "${line}"`);
    }

    return battleState;
};

const applyShadowResonance = (hunter, shadow) => {
    const ratio = 0.10;
    return {
        ...hunter,
        attack: Math.floor(hunter.attack + ((shadow.attack || 0) * ratio)),
        defense: Math.floor(hunter.defense + ((shadow.defense || 0) * ratio)),
        maxHp: Math.floor(hunter.maxHp + ((shadow.maxHp || 0) * ratio))
    };
};

const rollShadowAssist = (chance = 0.30) => {
    return Math.random() < chance;
};

const prepareCombatant = (source, type, id, shadowSquad = [], context = 'NORMAL', itemBonuses = null) => {
    const s = source.toObject ? source.toObject() : source;

    // 1. Extract base attributes
    let attributes = statCalculator.extractAttributes(s);

    // 2. Apply Shadow Resonance (Antigravity Core)
    // Active Hunter receives 5% of total Squad stats
    if (type === 'hunter' && shadowSquad && shadowSquad.length > 0) {
        const resonance = statCalculator.calculateShadowResonance(shadowSquad);
        attributes.str += resonance.str;
        attributes.vit += resonance.vit;
        attributes.agi += resonance.agi;
        attributes.int += resonance.int;
        attributes.per += resonance.per;
    }

    // 3. Determine entity type for stat bias
    let entityType = 'HUNTER';
    if (type === 'shadow' || (id.startsWith('shadow') && type === 'mob')) {
        entityType = (context === 'RAID') ? 'SHADOW_RAID' : 'SHADOW_SOLO';
    } else if (type === 'mob' && s.isBoss) {
        entityType = 'RAID_BOSS';
    } else if (type === 'mob') {
        entityType = 'MONSTER';
    }

    // 4. Calculate combat stats using centralized calculator
    let combatStats;

    if (s.useStatsAsIs) {
        // Use pre-calculated stats (e.g. from Gate Service)
        combatStats = {
            attack: s.attack,
            defense: s.defense,
            maxHp: s.maxHp,
            speed: s.speed,
            critPercent: s.critPercent || 5,
            specialPower: s.specialPower || 20
        };
        // Ensure Special Power is set
        if (!combatStats.specialPower) {
            const derived = statCalculator.calculateCombatStats({ ...s, attributes }, {
                rarity: s.rarity,
                entityType: entityType,
                applyInternalScale: true
            });
            combatStats.specialPower = derived.specialPower;
        }
    } else {
        combatStats = statCalculator.calculateCombatStats({ ...s, attributes }, {
            rarity: s.rarity,
            ascension: s.ascension || 0,
            itemBonuses: itemBonuses,
            entityType: entityType,
            context: context,
            applyInternalScale: true
        });
    }

    return {
        id,
        name: s.name,
        emoji: s.emoji || '',
        type,
        subType: s.subType || (type === 'shadow' ? 'shadow' : 'none'),
        level: s.level || 1,
        element: (s.type || s.element || 'Neutral').toUpperCase(),
        imageUrl: s.imageUrl,
        rarity: s.rarity || 'Common',

        // Attributes
        attributes: attributes,

        // Core Combat Stats (Scaled)
        maxHp: combatStats.maxHp,
        currentHp: combatStats.maxHp,
        attack: combatStats.attack,
        defense: combatStats.defense,
        speed: combatStats.speed,
        critPercent: combatStats.critPercent,
        specialPower: combatStats.specialPower,

        // Ratio Formula Component
        baseAtkConstant: combatStats.attack,

        // Mana System
        mana: 0,
        maxMana: 100,
        regen: s.regen || 10, // Default regen stat

        // Abilities
        passive: s.passive || { name: 'None', effect: 'none', value: 0 },
        special: s.specialAbility || s.special || {
            name: 'Basic Strike',
            description: 'Hits the enemy.',
            type: 'single_damage',
            value: 100,
            target: 'single_enemy',
            spCost: 100
        },

        // Class (Hunter Only)
        jobClass: s.jobClass || 'Fighter',

        // State Tracking
        activeBuffs: [],
        activeDebuffs: [],
        statusEffects: [],
        hasEnraged: false,
        isAlive: true
    };
};

/**
 * 2. Execute Turn
 * The core loop for a single turn of combat.
 */
const executeTurn = (battleState) => {
    // 1. Initialize Turn if queue is empty
    if (!battleState.actionQueue || battleState.actionQueue.length === 0) {
        battleState.turn++;

        // Limit turns
        if (battleState.turn > battleState.maxTurns) return checkBattleEnd(battleState);

        const allCombatants = [battleState.player, ...battleState.enemies].filter(c => c.isAlive);
        // Sort by Speed (descending)
        allCombatants.sort((a, b) => getEffectiveStat(b, 'speed') - getEffectiveStat(a, 'speed'));

        battleState.actionQueue = allCombatants.map(c => c.id);

        // Speed announcement for the fastest combatant
        const fastest = allCombatants[0];
        const speedAnnouncement = `${fastest.name} has faster speed! It goes first!`;

        // Push a fresh turn object to turnLog
        battleState.turnLog.push({
            turn: battleState.turn,
            events: [],
            speedAnnouncement: speedAnnouncement
        });
    }

    // 2. Get next combatant
    const nextId = battleState.actionQueue.shift();
    const combatant = [battleState.player, ...battleState.enemies].find(c => c.id === nextId);

    // If combatant is dead or missing, skip to next step or finish turn
    if (!combatant || !combatant.isAlive) {
        if (battleState.actionQueue.length > 0) return executeTurn(battleState);
        return checkBattleEnd(battleState);
    }

    const currentTurn = battleState.turnLog[battleState.turnLog.length - 1];

    // A. Apply Status Effects
    const statusLogs = applyStatusEffects(combatant);
    if (statusLogs.length > 0) currentTurn.events.push(...statusLogs);

    if (combatant.isAlive) {
        // B. Select Action
        let actionLog = '';

        // Check for Enrage (Mobs only)
        if (combatant.type === 'mob') {
            const enrageLog = checkEnrage(combatant);
            if (enrageLog) currentTurn.events.push(enrageLog);
        }

        // Check Special / Equipped Skill
        if (combatant.mana >= 100) {
            if (combatant.type === 'hunter' && battleState.originalHunter) {
                const skillLog = triggerEquippedSkill(combatant, battleState.originalHunter, battleState);
                if (skillLog) {
                    actionLog = skillLog;
                }
            } else {
                actionLog = triggerSpecialAttack(combatant, battleState);
            }
        } else {
            // Basic Attack
            const targets = combatant.type === 'hunter'
                ? battleState.enemies.filter(e => e.isAlive)
                : [battleState.player];

            if (targets.length > 0) {
                const target = targets[Math.floor(Math.random() * targets.length)];
                actionLog = performBasicAttack(combatant, target, battleState);
            }
        }

        if (actionLog) currentTurn.events.push(actionLog);

        // -- Shadow Assist (Antigravity Core) --
        // 25% chance for a shadow from the squad to follow-up after Hunter's turn
        if (combatant.type === 'hunter' && battleState.shadows && battleState.shadows.length > 0) {
            if (rollShadowAssist(0.30)) {
                const shadow = battleState.shadows[Math.floor(Math.random() * battleState.shadows.length)];
                const targets = battleState.enemies.filter(e => e.isAlive);

                if (targets.length > 0) {
                    const target = targets[Math.floor(Math.random() * targets.length)];

                    // Shadow Damage Logic
                    // Shadows use their own Attack Stat now
                    const sAtk = shadow.attack || 10;
                    const tDef = getEffectiveStat(target, 'defense');

                    // Formula: (Shadow Atk * 1.5) - (Target Def * 0.5)
                    let shadowDamage = Math.floor((sAtk * 1.5) - (tDef * 0.5));
                    if (shadowDamage < 1) shadowDamage = 1;

                    takeDamage(target, shadowDamage);
                    currentTurn.events.push(`[SHADOW] **${shadow.name}** emerges from the shadows! (Dealt **${shadowDamage}** damage)`);
                }
            }
        }

        // C. Decrement Buffs/Debuffs
        updateEffectsDuration(combatant);
    }

    // Check Win Condition after this specific action
    return checkBattleEnd(battleState);
};

const applyElementalStatus = (attacker, target, battleState) => {
    const statusChance = 0.15; // 15% chance
    if (Math.random() > statusChance) return null;

    const statusMap = {
        'FIRE': 'BURN',
        'WATER': 'SLOW',
        'NATURE': 'POISON',
        'LIGHT': 'BLIND',
        'DARK': 'CURSE'
    };

    const statusType = statusMap[attacker.element];
    if (!statusType) return null;

    const config = STATUS_EFFECTS[statusType];

    // Check if target already has this status to avoid stacking same type
    if (target.statusEffects.some(s => s.type === statusType)) return null;

    target.statusEffects.push({
        type: statusType,
        turns: config.duration,
        appliedBy: attacker.name,
        appliedByAtk: attacker.attack || 0,
        icon: config.icon
    });

    return `${config.icon} **${target.name}** is **${config.description}**!`;
};

const executeAttack = (attacker, defender, battleState) => {
    // 1. Stun Check
    const stunEffect = attacker.statusEffects.find(s => s.type === 'STUN');
    if (stunEffect) {
        return `[STUN] **${attacker.name}** is stunned and skips their turn!`;
    }

    // 2. Accuracy check (BLIND reduces hit chance)
    let accuracy = 0.95; // 95% base
    const blindEffect = attacker.statusEffects.find(s => s.type === 'BLIND');
    if (blindEffect) {
        accuracy -= STATUS_EFFECTS.BLIND.accuracyReduction;
    }

    // 2. Dodge check (speed-based + BLIND bonus)
    // Formula: min( (spd / opp_spd) * 0.1, 0.3 ) + Blind Bonus
    let dodgeChance = Math.min((defender.speed / attacker.speed) * 0.1, 0.3);
    const defenderBlindEffect = defender.statusEffects.find(s => s.type === 'BLIND');
    if (defenderBlindEffect) {
        dodgeChance += STATUS_EFFECTS.BLIND.dodgeGrant;
    }

    // Check for Dodge Buff
    const dodgeBuff = (defender.activeBuffs || []).find(b => b.stat === 'dodge');
    if (dodgeBuff) {
        dodgeChance += (dodgeBuff.value / 100);
    }

    // Miss check
    if (Math.random() > accuracy || Math.random() < dodgeChance) {
        return `[MISS] **${attacker.name}**'s attack missed!`;
    }

    // 3. Calculate damage (Ratio-based v1.2)
    const atk = getEffectiveStat(attacker, 'attack');
    const def = Math.max(1, getEffectiveStat(defender, 'defense'));
    const baseAtk = attacker.baseAtkConstant;

    // damage = (((BASE_ATK / DEF) * (ATK / 2.9) + (2200 / DEF)) / 3 * ELEMENT_MOD * CRIT_MOD)
    const typeMod = getTypeMultiplier(attacker.element, defender.element);

    // Crit Check
    let critChance = (attacker.critPercent || 0) / 100;
    if (blindEffect) {
        critChance *= (1 - STATUS_EFFECTS.BLIND.critReduction);
    }
    const isCrit = Math.random() < critChance;
    const critMod = isCrit ? 1.75 : 1.0;

    let damage = ((baseAtk / def) * (atk / 2.9) + (CONSTANTS.BATTLE.BASE_SCALAR / def)) / 3;

    // Apply Curse Debuff (+20% damage)
    const curseEffect = defender.statusEffects.find(s => s.type === 'CURSE');
    if (curseEffect) {
        damage *= (1 + STATUS_EFFECTS.CURSE.defReduction);
    }

    damage *= typeMod * critMod;

    // 4. Level Gap Modifier
    const levelGap = attacker.level - defender.level;
    if (levelGap >= 20) damage *= 1.5;
    else if (levelGap <= -20) damage *= 0.3;

    const finalDamage = Math.max(1, Math.floor(damage));
    takeDamage(defender, finalDamage);

    // 5. Build Log (AniGame style with element type)
    const prefix = attacker.type === 'hunter' ? '+ ' : '- ';
    const elementName = attacker.element ? attacker.element.toLowerCase() : 'physical';
    let log = `${prefix}ATTACK ${attacker.name} attacks!\ninflicting ${finalDamage} ${elementName} damage to ${defender.name}!`;
    if (isCrit) log += `\n[CRIT] **CRITICAL HIT!**`;
    if (typeMod > 1) log += `\n[EFFECTIVE] **Super Effective!**`;

    // 6. Proc Stun on Crit (10% chance)
    if (isCrit && Math.random() < 0.10) {
        if (!defender.statusEffects.some(s => s.type === 'STUN')) {
            defender.statusEffects.push({ type: 'STUN', turns: 1, icon: '[STUN]' });
            log += `\n[STUN] **${defender.name}** is stunned!`;
        }
    }

    // 7. Apply Elemental Status
    const statusLog = applyElementalStatus(attacker, defender, battleState);
    if (statusLog) log += `\n${statusLog}`;

    // 8. Mana Logic (only on damage dealt/taken)
    gainMana(attacker, finalDamage, 'attack', battleState);
    gainMana(defender, finalDamage, 'hit', battleState);

    return log;
};

const performBasicAttack = (attacker, defender, battleState) => {
    return executeAttack(attacker, defender, battleState);
};

const calculateDamage = (attacker, defender, isSpecial = false, multiplier = 1.0) => {
    const atk = getEffectiveStat(attacker, 'attack') * multiplier;
    const def = Math.max(1, getEffectiveStat(defender, 'defense'));
    const baseAtk = attacker.baseAtkConstant;

    const typeMod = getTypeMultiplier(attacker.element, defender.element);

    // Crit Check (Simplified for skills, skip Blind here as it's mainly for basics/accuracy flow, but keep base crit)
    const isCrit = Math.random() < (attacker.critPercent / 100);
    const critMod = isCrit ? 1.75 : 1.0;

    let damage = ((baseAtk / def) * (atk / 2.9) + (CONSTANTS.BATTLE.BASE_SCALAR / def)) / 3;

    const curseEffect = defender.statusEffects.find(s => s.type === 'CURSE');
    if (curseEffect) damage *= 1.2;

    damage *= typeMod * critMod;

    const levelGap = attacker.level - defender.level;
    if (levelGap >= 20) damage *= 1.5;
    else if (levelGap <= -20) damage *= 0.3;

    return {
        damage: Math.max(1, Math.floor(damage)),
        isCrit,
        typeMod
    };
};

/**
 * 3b. Trigger Equipped Active Skill (100 Mana)
 */
const triggerEquippedSkill = (caster, originalSource, battleState) => {
    // Position-based rotation scaffolding (single-hunter uses index 0)
    const casterPosition = 0;
    const positionCount = battleState.skillPositionCount || 1;
    if ((battleState.currentSkillPositionIndex % positionCount) !== casterPosition) {
        return null;
    }

    // Check if caster can use equipped skill
    const skillCheck = skillService.canUseEquippedSkill(originalSource, caster.mana);

    if (!skillCheck.canUse || !skillCheck.skill) {
        // Fallback to regular special attack
        return null;
    }

    const skill = skillCheck.skill;
    const prefix = caster.type === 'hunter' ? '+ ' : '- ';

    // Reset Mana
    caster.mana = 0;

    // Target Selection
    let targets = [];
    if (skill.type === 'aoe_damage' || skill.type === 'multi_hit_aoe') {
        targets = caster.type === 'hunter'
            ? battleState.enemies.filter(e => e.isAlive)
            : [battleState.player];
    } else {
        // Single target
        const possible = caster.type === 'hunter'
            ? battleState.enemies.filter(e => e.isAlive)
            : [battleState.player];
        if (possible.length > 0) targets = [possible[Math.floor(Math.random() * possible.length)]];
    }

    if (targets.length === 0) {
        return `${caster.name} tries to use ${skill.name} but finds no targets!`;
    }

    // Self-buff skills: apply effects only
    if (skill.type === 'self_buff') {
        const log = skillService.formatSkillLog(skill, caster.name, caster.name, 0);

        skill.effects.forEach(effect => {
            if (effect.type === 'attack_buff') {
                addBuff(caster, 'attack', effect.value || 25, effect.duration || 3);
            }
            if (effect.type === 'defense_buff') {
                addBuff(caster, 'defense', effect.value || 40, effect.duration || 3);
            }
            if (effect.type === 'speed_buff') {
                addBuff(caster, 'speed', effect.value || 30, effect.duration || 2);
            }
            if (effect.type === 'dodge_buff') {
                addBuff(caster, 'dodge', effect.value || 50, effect.duration || 2);
            }
            if (effect.type === 'heal_self') {
                const healAmount = Math.floor(caster.maxHp * effect.percent);
                caster.currentHp = Math.min(caster.maxHp, caster.currentHp + healAmount);
            }
        });

        battleState.currentSkillPositionIndex = (battleState.currentSkillPositionIndex + 1) % positionCount;
        return log;
    }

    // Calculate Base Damage using custom formula
    const baseDamage = skillService.calculateSkillDamage(skill, caster);

    // Start building log with narrative style
    const targetName = targets[0].name;
    let log = skillService.formatSkillLog(skill, caster.name, targetName, skill.hitCount || 0);

    // Apply Damage and Effects
    if (skill.type === 'multi_hit' || skill.type === 'multi_hit_aoe') {
        // Multi-hit skills
        const hitCount = skill.hitCount || 1;
        const damagePerHit = Math.floor(baseDamage * (skill.formula.multiplierPerHit || 0.5));

        let totalDamage = 0;
            targets.forEach(target => {
                for (let i = 0; i < hitCount; i++) {
                    const finalDmg = applyDefenseToSkillDamage(damagePerHit, caster, target);
                    takeDamage(target, finalDmg);
                    totalDamage += finalDmg;
                }
                gainMana(caster, totalDamage, 'attack', battleState);
                gainMana(target, totalDamage, 'hit', battleState);
                log += `\n${prefix}${target.name} takes **${totalDamage}** damage! (${hitCount} hits)`;
            });
    } else {
        // Single-hit skills
        targets.forEach(target => {
            let finalDmg = applyDefenseToSkillDamage(baseDamage, caster, target);

            // Apply effect modifiers (no ignore_defense)
            skill.effects.forEach(effect => {
                if (effect.type === 'extra_vs_dark' && target.element === 'DARK') {
                    finalDmg = Math.floor(finalDmg * effect.multiplier);
                }
            });

            takeDamage(target, finalDmg);
            gainMana(caster, finalDmg, 'attack', battleState);
            gainMana(target, finalDmg, 'hit', battleState);
            log += `\n${prefix}${target.name} takes **${finalDmg}** damage!`;
        });
    }

    // Apply Additional Effects
    skill.effects.forEach(effect => {
        if (effect.type === 'bleed' && Math.random() < (effect.chance || 1.0)) {
            targets.forEach(t => {
                if (t.isAlive) {
                    t.statusEffects.push({
                        type: 'bleed',
                        turns: effect.duration || 3,
                        appliedByAtk: caster.attack || 0,
                        icon: '????',
                        value: effect.damagePercent || 0.08
                    });
                    log += `\n[BLEED] **${t.name}** is bleeding!`;
                }
            });
        }

        if (effect.type === 'burn' && Math.random() < (effect.chance || 1.0)) {
            targets.forEach(t => {
                if (t.isAlive) {
                    t.statusEffects.push({
                        type: 'BURN',
                        turns: effect.duration || 3,
                        appliedByAtk: caster.attack || 0,
                        icon: '[BURN]'
                    });
                    log += `\n[BURN] **${t.name}** is burning!`;
                }
            });
        }

        if (effect.type === 'stun' && Math.random() < (effect.chance || 1.0)) {
            targets.forEach(t => {
                if (t.isAlive && !t.statusEffects.some(s => s.type === 'STUN')) {
                    t.statusEffects.push({
                        type: 'STUN',
                        turns: effect.duration || 1,
                        icon: '[STUN]'
                    });
                    log += `\n[STUN] **${t.name}** is stunned!`;
                }
            });
        }

        if (effect.type === 'slow' && Math.random() < (effect.chance || 1.0)) {
            targets.forEach(t => {
                if (t.isAlive) {
                    t.statusEffects.push({
                        type: 'SLOW',
                        turns: effect.duration || 2,
                        icon: '[SLOW]'
                    });
                    log += `\n[SLOW] **${t.name}** is slowed!`;
                }
            });
        }

        if (effect.type === 'armor_break' || effect.type === 'defense_break') {
            targets.forEach(t => {
                if (t.isAlive) {
                    addDebuff(t, 'defense', effect.value || 40, effect.duration || 3);
            log += `\n[DEF-] **${t.name}**'s defense is shattered!`;
                }
            });
        }

        if (effect.type === 'attack_buff') {
            addBuff(caster, 'attack', effect.value || 25, effect.duration || 3);
            log += `\n[ATK+] **${caster.name}**'s attack increased!`;
        }

        if (effect.type === 'defense_buff') {
            addBuff(caster, 'defense', effect.value || 40, effect.duration || 3);
            log += `\n[DEF+] **${caster.name}**'s defense increased!`;
        }

        if (effect.type === 'speed_buff') {
            addBuff(caster, 'speed', effect.value || 30, effect.duration || 2);
            log += `\n[SPD+] **${caster.name}** moves faster!`;
        }

        if (effect.type === 'dodge_buff') {
            addBuff(caster, 'dodge', effect.value || 50, effect.duration || 2);
            log += `\n[DODGE] **${caster.name}** becomes intangible! (+${effect.value}% Dodge)`;
        }

        if (effect.type === 'lifesteal') {
            const healAmount = Math.floor(targets.reduce((sum, t) => sum + (t.lastDamageTaken || 0), 0) * effect.percent);
            caster.currentHp = Math.min(caster.maxHp, caster.currentHp + healAmount);
            log += `\n[LIFESTEAL] **${caster.name}** drains **${healAmount}** HP!`;
        }

        if (effect.type === 'heal_self') {
            const healAmount = Math.floor(caster.maxHp * effect.percent);
            caster.currentHp = Math.min(caster.maxHp, caster.currentHp + healAmount);
            log += `\n[HEAL] **${caster.name}** restores **${healAmount}** HP!`;
        }

        if (effect.type === 'guaranteed_crit' && Math.random() < (effect.chance || 1.0)) {
            log += `\n[CRIT] **CRITICAL HIT!**`;
        }
    });

    battleState.currentSkillPositionIndex = (battleState.currentSkillPositionIndex + 1) % positionCount;
    return log;
};

/**
 * Helper: Apply Defense to Skill Damage
 */
const applyDefenseToSkillDamage = (baseDamage, attacker, defender) => {
    const def = Math.max(1, getEffectiveStat(defender, 'defense'));
    const typeMod = getTypeMultiplier(attacker.element, defender.element);

    // Simplified damage reduction
    let damage = baseDamage * (100 / (100 + def * 0.5));
    damage *= typeMod;

    // Level gap modifier
    const levelGap = attacker.level - defender.level;
    if (levelGap >= 20) damage *= 1.5;
    else if (levelGap <= -20) damage *= 0.3;

    // Store last damage for lifesteal calculations
    const finalDmg = Math.max(1, Math.floor(damage));
    defender.lastDamageTaken = finalDmg;

    return finalDmg;
};

/**
 * 4. Trigger Special Attack
 */
const triggerSpecialAttack = (caster, battleState) => {
    const special = caster.special;
    if (!special) return `${caster.name} tries to use a skill but fails!`;

    // Reset Mana
    caster.mana = 0;

    const prefix = caster.type === 'hunter' ? '+ ' : '- ';
    let log = `${prefix}${caster.name} activates ${special.name}!`;

    // Target Selection
    let targets = [];
    if (special.target === 'self') targets = [caster];
    else if (special.target === 'all_enemies') {
        targets = caster.type === 'hunter'
            ? battleState.enemies.filter(e => e.isAlive)
            : [battleState.player];
    } else {
        // Single Enemy
        const possible = caster.type === 'hunter'
            ? battleState.enemies.filter(e => e.isAlive)
            : [battleState.player];
        if (possible.length > 0) targets = [possible[Math.floor(Math.random() * possible.length)]];
    }

    // Apply Effect
    const multiplier = ((special.value || 100) / 100) || 1.0;
    const specialType = (special.type || '').toLowerCase();

    if (specialType.includes('damage')) {
        targets.forEach(t => {
            if (!t || !t.isAlive) return;
            const result = calculateDamage(caster, t, true, multiplier);
            takeDamage(t, result.damage);
            gainMana(caster, result.damage, 'attack', battleState);
            gainMana(t, result.damage, 'hit', battleState);
            log += `\n${prefix}Hits ${t.name} for ${result.damage} damage!`;

            // Execute Bonus
            if (special.type === 'execute' && (t.currentHp / t.maxHp) < 0.30) {
                const execDmg = Math.floor(result.damage * 0.5);
                takeDamage(t, execDmg);
                log += ` (Execution Bonus: +${execDmg})`;
            }
        });
    }
    else if (special.type === 'self_heal') {
        const healAmount = Math.floor(caster.maxHp * multiplier);
        caster.currentHp = Math.min(caster.maxHp, caster.currentHp + healAmount);
        log += `\n${prefix}Healed for ${healAmount} HP!`;
    }
    else if (special.type === 'self_buff') {
        addBuff(caster, 'attack', multiplier * 100, special.duration || 3);
        log += `\n${prefix}Gained +${special.value}% ATK for ${special.duration || 3} turns!`;
    }
    else if (special.type === 'debuff') {
        targets.forEach(t => {
            if (!t || !t.isAlive) return;
            const amount = (special.effect && special.effect.enemyDefensePercent) ? Math.abs(special.effect.enemyDefensePercent) : (special.value || 10);
            addDebuff(t, 'defense', amount, special.duration || 3);
            log += `\n${prefix}${t.name} suffers -${amount}% DEF for ${special.duration || 3} turns!`;
        });
    }
    else if (special.type === 'dot') {
        targets.forEach(t => {
            if (!t || !t.isAlive) return;
            t.statusEffects.push({
                type: 'POISON',
                turns: special.duration || 3,
                icon: '[POISON]'
            });
            log += `\n${prefix}${t.name} is afflicted with poison!`;
        });
    }

    return log;
};

/**
 * 5. Check Enrage (Mobs Only)
 */
const checkEnrage = (mob) => {
    if (mob.hasEnraged || mob.currentHp <= 0) return null;

    if (mob.currentHp < (mob.maxHp * 0.30)) {
        mob.hasEnraged = true;
        // Apply Enrage Buffs
        addBuff(mob, 'attack', 35, 99); // Permanent
        addBuff(mob, 'speed', 20, 99);
        return `[ENRAGE] **${mob.name}** is **ENRAGED**! (+35% ATK, +20% SPD)`;
    }
    return null;
};

/**
 * 6. Apply Status Effects
 */
const applyStatusEffects = (combatant) => {
    const logs = [];
    const effects = [...combatant.statusEffects];

    effects.forEach(effect => {
        const type = (effect.type || '').toUpperCase();

        if (type === 'BURN' || type === 'POISON') {
            let damageVal = 0;
            if (type === 'BURN') {
                const baseAtk = effect.appliedByAtk || combatant.attack || 0;
                damageVal = Math.floor(baseAtk * 0.05);
            } else if (type === 'POISON') {
                damageVal = Math.floor(combatant.maxHp * 0.03);
            }

            takeDamage(combatant, damageVal);
            logs.push(`${effect.icon} **${combatant.name}** takes **${damageVal}** ${type.toLowerCase()} damage!`);
        } else if (type === 'BLEED') {
            const pct = effect.value || 0.08;
            const damageVal = Math.floor(combatant.maxHp * pct);
            takeDamage(combatant, damageVal);
            logs.push(`🩸 **${combatant.name}** bleeds for **${damageVal}** damage!`);
        } else if (type === 'REGEN') {
            const heal = Math.floor(combatant.maxHp * (effect.value / 100));
            combatant.currentHp = Math.min(combatant.maxHp, combatant.currentHp + heal);
            logs.push(`💚 **${combatant.name}** regenerates **${heal}** HP.`);
        }

        effect.turns--;
    });

    combatant.statusEffects = combatant.statusEffects.filter(e => e.turns > 0);
    return logs;
};
const applyPassiveEffects = (combatant) => {
    if (!combatant.passive || !combatant.passive.effect) return;

    const { effect, value } = combatant.passive;
    // console.log(`[Battle] Applying passive ${effect} (${value}) to ${combatant.name}`);

    if (effect.startsWith('atk_boost')) combatant.attack = Math.floor(combatant.attack * (1 + value / 100));
    if (effect.startsWith('def_boost')) combatant.defense = Math.floor(combatant.defense * (1 + value / 100));
    if (effect.startsWith('hp_boost')) {
        const oldMax = combatant.maxHp;
        combatant.maxHp = Math.floor(combatant.maxHp * (1 + value / 100));
        combatant.currentHp += (combatant.maxHp - oldMax);
    }
    if (effect.startsWith('speed_boost')) combatant.speed = Math.floor(combatant.speed * (1 + value / 100));
};

/**
 * 11. Mana Gain Helper
 */
const gainMana = (combatant, amount, source, battleState) => {
    if (!amount || amount <= 0) return;

    const maxGain = Math.floor(combatant.maxMana * 0.35);
    const gain = Math.min(Math.floor(amount), maxGain);

    combatant.mana = Math.min(combatant.maxMana, combatant.mana + gain);
};

// --- Utilities ---

const takeDamage = (combatant, amount) => {
    combatant.currentHp = Math.max(0, combatant.currentHp - amount);
    if (combatant.currentHp === 0) combatant.isAlive = false;
};

const addBuff = (combatant, stat, value, turns) => {
    // Remove existing buff of same stat to avoid stacking same type
    combatant.activeBuffs = combatant.activeBuffs.filter(b => b.stat !== stat);
    combatant.activeBuffs.push({ stat, value, turns });
};

const updateEffectsDuration = (combatant) => {
    combatant.activeBuffs.forEach(b => b.turns--);
    combatant.activeBuffs = combatant.activeBuffs.filter(b => b.turns > 0);

    combatant.activeDebuffs.forEach(b => b.turns--);
    combatant.activeDebuffs = combatant.activeDebuffs.filter(b => b.turns > 0);
};

// getEffectiveStat moved to top for v1.2 clarity

const checkBattleEnd = (battleState) => {
    if (!battleState.player.isAlive) {
        battleState.winner = 'monster';
        return true;
    }
    if (!battleState.enemies.some(e => e.isAlive)) {
        battleState.winner = 'hunter';
        return true;
    }
    if (battleState.turn >= battleState.maxTurns) {
        // Timeout Rule: If Player HP > Enemy HP, Win.
        const pMod = battleState.player.currentHp / battleState.player.maxHp;
        const eMod = battleState.enemies[0].currentHp / battleState.enemies[0].maxHp;
        battleState.winner = pMod >= eMod ? 'hunter' : 'monster';
        return true;
    }
    return false;
};

/**
 * 9. Visual Log Formatter used by UI
 */
const generateCombatLog = (battleState) => {
    // This function can be used to format the text log if needed,
    // but SystemUI usually handles the embed creation from `battleState.turnLog`.
    return battleState.turnLog.map(t =>
        `**Turn ${t.turn}**\n${t.events.join('\n')}`
    ).join('\n\n');
};

const syncHunterStats = (hunterDoc) => {
    return statCalculator.syncHunterStats(hunterDoc);
};

/**
 * 4. Start Interactive Battle (Shared Logic)
 * Handles the UI loop for Gate, Hunt, and Red Gates.
 */
const startBattle = async (ctx, hunter, enemy, isRedGate = false) => {
    const { reply, userId } = ctx;
    const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

    // 1. Initial Embed
    const startEmbed = SystemUI.createSystemEmbed(
        isRedGate ? 'RED GATE DETECTED' : 'BATTLE START',
        `**${hunter.name}** VS **${enemy.name}**\n\n` +
        `**Enemy Stats:**\n` +
        `HP: ${enemy.maxHp}\nATK: ${enemy.attack}\nDEF: ${enemy.defense}`,
        isRedGate ? 'WARNING_RED' : 'SYSTEM_BLUE'
    );

    // Auto-start for Red Gate since the button was already clicked in the Service
    let message = await reply({ embeds: [startEmbed] });

    // 2. Initialize Logic
    // Normalize enemy array
    const enemies = Array.isArray(enemy) ? enemy : [enemy];
    const squadIds = (ctx.dbUser.shadowSquad || []).map(id => id.toString());
    const activeSquad = (ctx.dbUser.shadows || []).filter(s => squadIds.includes(s._id.toString()));

    // Item Bonuses
    const { getItemAttributeBonuses } = require('./itemService');
    // Check if instanceId exists (it might not for dev commands/temp hunters)
    const itemBonuses = hunter.instanceId ? getItemAttributeBonuses(ctx.dbUser, hunter.instanceId) : { str: 0, vit: 0, agi: 0, int: 0, per: 0 };

    const battleState = await initializeBattle(
        hunter,
        enemies,
        activeSquad,
        itemBonuses,
        { initialHp: hunter.hp } // Respect buffed HP from Red Gate
    );

    // 3. Battle Loop
    let battleOver = false;

    // Delay helper
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));

    while (!battleOver) {
        executeTurn(battleState);

        // Update UI every 2 turns or on end
        if (battleState.turn % 2 === 0 || battleState.winner) {
            const battlePayload = await SystemUI.createBattleUpdateEmbed(battleState.turn, battleState);
            await message.edit({ ...battlePayload }).catch(() => { });
            await sleep(CONSTANTS.TIMEOUTS.TURN_DELAY);
        }

        if (battleState.winner) battleOver = true;
    }

    // 4. Handle End State
    const isWin = battleState.winner === 'hunter';
    const finalHp = battleState.player.currentHp;

    // Save Result Logic
    if (isWin) {
        // Update User Stats
        if (isRedGate) {
            // Special Red Gate Rewards Logic
            // Arise is handled via active GateRun state

            // Add Red Gate Clear Rewards (Bonus XP/Gold)
            const goldReward = enemy.level * 500;
            const xpReward = enemy.level * 200;

            const userService = require('./userService');
            const { levelUpCount } = userService.checkPlayerLevelUp(ctx.dbUser, xpReward);

            ctx.dbUser.gold += goldReward;
            await ctx.dbUser.save();

            let rewardMsg = `**Rewards:** +${goldReward} Gold, +${xpReward} XP`;
            if (levelUpCount > 0) {
                rewardMsg += `\n[LEVEL UP] (Lv.${ctx.dbUser.level})`;
            }

            const winEmbed = SystemUI.createSystemEmbed(
                'DUNGEON BREAK CLEARED',
                `You survived the Red Gate!\n\n` +
                `**Target:** ${enemy.name} (Lv.${enemy.level})\n` +
                `${rewardMsg}\n\n` +
                `ARISE AVAILABLE (Gate Run)\n` +
                `Use \`/arise\` now.`,
                'LEGENDARY_ORANGE'
            );

            await message.edit({ embeds: [winEmbed] });
        }
    } else {
        const lossEmbed = SystemUI.createSystemEmbed(
            'DEFEATED',
            `You were overwhelmed by **${enemy.name}**...`,
            'WARNING_RED'
        );
        await message.edit({ embeds: [lossEmbed] });
    }

    return battleState;
};

module.exports = {
    initializeBattle,
    startBattle, // Export the new function
    executeTurn,
    syncHunterStats,
    prepareCombatant,
    calculateDamage,
    applyShadowResonance,
    rollShadowAssist,
    simulateBattle: (h, m) => { return initializeBattle(h, [m]); }
};










