/**
 * Battle Service
 * Implements combat mechanics based on spec Section 6.
 */

const getTypeMultiplier = (attackerType, defenderType) => {
    const chart = {
        'Fire': { 'Nature': 1.5, 'Water': 0.67 },
        'Water': { 'Fire': 1.5, 'Nature': 0.67 },
        'Nature': { 'Water': 1.5, 'Fire': 0.67 },
        'Light': { 'Dark': 1.5 },
        'Dark': { 'Light': 1.5 }
    };

    if (chart[attackerType] && chart[attackerType][defenderType]) {
        return chart[attackerType][defenderType];
    }
    return 1.0;
};

const calculateDodgeChance = (attackerSpeed, defenderSpeed) => {
    const speedDiff = defenderSpeed - attackerSpeed;
    if (speedDiff <= 0) return 0;

    // +2% dodge per 5 speed difference, max 20%
    const dodgeChance = Math.min((Math.floor(speedDiff / 5) * 0.02), 0.20);
    return dodgeChance;
};

const checkDoubleAttack = (attackerSpeed, defenderSpeed) => {
    const speedDiff = attackerSpeed - defenderSpeed;
    if (speedDiff >= 10) {
        return Math.random() < 0.30; // 30% chance
    }
    return false;
};

const calculateDamage = (attacker, defender, isSpecial = false) => {
    // Base Damage: (ATK * 0.8) + random(1, 10)
    const baseDamage = (attacker.attack * 0.8) + (Math.floor(Math.random() * 10) + 1);

    // Apply Defense: damage - (DEF * 0.5)
    let damageAfterDef = baseDamage - (defender.defense * 0.5);
    if (damageAfterDef < 1) damageAfterDef = 1;

    // Apply Type Effectiveness
    const typeMultiplier = getTypeMultiplier(attacker.type, defender.type);
    let finalDamage = Math.floor(damageAfterDef * typeMultiplier);

    // Check for Dodge
    const dodgeChance = calculateDodgeChance(attacker.speed, defender.speed);
    if (Math.random() < dodgeChance) {
        return { damage: 0, dodged: true, special: false };
    }

    // Handle Special Ability
    let specialTriggered = false;
    const ability = attacker.specialAbility;
    if (isSpecial && ability && attacker.currentSP >= ability.spCost) {
        if (Math.random() < (ability.procRate || 0.20)) {
            // SP scaling: (specialPower / 100) * 0.5
            const spBonus = (attacker.specialPower / 100) * 0.5;
            const specialMultiplier = ability.damageMultiplier * (1 + spBonus);

            finalDamage = Math.floor(finalDamage * specialMultiplier);
            attacker.currentSP -= ability.spCost;
            specialTriggered = true;
        }
    }

    return { damage: finalDamage, dodged: false, special: specialTriggered };
};

/**
 * Simulates a battle between a hunter and a monster
 * @param {Object} hunter - The hunter combatant
 * @param {Object} monster - The monster combatant
 * @returns {Object} - Battle result and log
 */
const simulateBattle = (hunter, monster) => {
    // Initialize combatants (ensure they have required stats)
    const h = { ...hunter, currentHp: hunter.maxHp, currentSP: hunter.specialPower };
    const m = { ...monster, currentHp: monster.maxHp, currentSP: monster.specialPower };

    const log = [];
    let winner = null;
    const maxTurns = 12;

    // Determine Turn Order based on SPEED
    let attacker = h.speed >= m.speed ? h : m;
    let defender = attacker === h ? m : h;

    for (let turn = 1; turn <= maxTurns; turn++) {
        const turnData = { turn, actions: [] };

        // Process Attacker Turn (including potential double attack)
        const performAttack = (currentAttacker, currentDefender) => {
            // Try to trigger special if possible
            const attackResult = calculateDamage(currentAttacker, currentDefender, true);
            currentDefender.currentHp -= attackResult.damage;
            if (currentDefender.currentHp < 0) currentDefender.currentHp = 0;

            turnData.actions.push({
                attacker: currentAttacker.name,
                damage: attackResult.damage,
                dodged: attackResult.dodged,
                special: attackResult.special,
                defenderHp: currentDefender.currentHp,
                // Track complete battle state for embeds
                hunterHp: h.currentHp,
                monsterHp: m.currentHp,
                hunterSP: h.currentSP,
                monsterSP: m.currentSP
            });

            return currentDefender.currentHp <= 0;
        };

        // 1. Initial Attack
        if (performAttack(attacker, defender)) {
            log.push(turnData);
            winner = attacker === h ? 'hunter' : 'monster';
            break;
        }

        // 2. Double Attack Chance
        if (checkDoubleAttack(attacker.speed, defender.speed)) {
            if (performAttack(attacker, defender)) {
                log.push(turnData);
                winner = attacker === h ? 'hunter' : 'monster';
                break;
            }
        }

        // 3. SP Regeneration (10% of max per turn)
        const regenSP = (combatant) => {
            const regenAmount = Math.floor(combatant.specialPower * 0.10);
            combatant.currentSP = Math.min(combatant.currentSP + regenAmount, combatant.specialPower);
        };
        regenSP(attacker);
        regenSP(defender);

        log.push(turnData);

        // Swap roles for next turn
        [attacker, defender] = [defender, attacker];
    }

    // Handle Turn Limit reached
    if (!winner) {
        const hunterHpPercent = (h.currentHp / h.maxHp);
        const monsterHpPercent = (m.currentHp / m.maxHp);

        if (hunterHpPercent > monsterHpPercent) {
            winner = 'hunter';
        } else if (monsterHpPercent > hunterHpPercent) {
            winner = 'monster';
        } else {
            winner = 'hunter'; // Tie favors player
        }
    }

    return {
        winner,
        log,
        finalStats: {
            hunter: { hp: h.currentHp, sp: h.currentSP },
            monster: { hp: m.currentHp, sp: m.currentSP }
        }
    };
};

module.exports = {
    simulateBattle,
    getTypeMultiplier,
    calculateDodgeChance,
    checkDoubleAttack,
    calculateDamage
};
