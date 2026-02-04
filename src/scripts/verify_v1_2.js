const { prepareCombatant, calculateDamage } = require('../services/battleService');
const { checkPlayerLevelUp } = require('../services/userService');
const CONSTANTS = require('../utils/constants');

async function verify() {
    console.log('🧪 Starting Antigravity Core v1.2 Verification...');

    let failures = 0;

    // 1. Test Rarity Multipliers
    console.log('\n--- 1. Rarity Multipliers ---');
    const rarities = ['Common', 'Rare', 'Epic', 'SR'];
    const expectedMults = { Common: 1.0, Rare: 1.2, Epic: 1.4, SR: 1.6 };

    for (const r of rarities) {
        const dummyHunter = {
            name: 'Test', rarity: r, jobClass: 'Fighter',
            str: 10, vit: 10, agi: 10, int: 10, per: 10,
            baseHp: 100, baseAtk: 10, baseDef: 10, baseSpeed: 10
        };
        const combatant = prepareCombatant(dummyHunter, 'hunter', 'test_id');

        // baseAtk from attributes: (10*2.0) + (10*0.8) + (10*0.5) = 20 + 8 + 5 = 33
        // finalAtk: floor(33 * rarityMult * hunterBias(1.0) * 10) = rarityMult * 330
        const expectedAtk = Math.floor(33 * expectedMults[r] * 1.0 * 10);
        if (combatant.attack === expectedAtk) {
            console.log(`✅ ${r} Multiplier: ${expectedMults[r]}x matched (ATK: ${combatant.attack})`);
        } else {
            console.error(`❌ ${r} Multiplier FAIL: Expected ${expectedAtk}, got ${combatant.attack}`);
            failures++;
        }
    }

    // 2. Test Stat Bias (Context-Aware)
    console.log('\n--- 2. Stat Bias (Context-Aware) ---');
    const dummyShadow = {
        name: 'Shadow', rarity: 'SR', jobClass: 'Tanker',
        str: 10, vit: 10, agi: 10, int: 10, per: 10,
        baseHp: 100, baseAtk: 10, baseDef: 10, baseSpeed: 10
    };

    // Solo context (0.8x)
    const soloShadow = prepareCombatant(dummyShadow, 'shadow', 'shadow_id', [], 'NORMAL');
    // baseAtk 33 * SR 1.6 * Solo 0.8 * 10 = 33 * 1.6 * 8 = 422.4 -> 422
    const expectedSoloAtk = Math.floor(33 * 1.6 * 0.8 * 10);
    if (soloShadow.attack === expectedSoloAtk) {
        console.log(`✅ Shadow Solo Bias (0.8x) matched: ${soloShadow.attack}`);
    } else {
        console.error(`❌ Shadow Solo Bias FAIL: Expected ${expectedSoloAtk}, got ${soloShadow.attack}`);
        failures++;
    }

    // Raid context (1.1x)
    const raidShadow = prepareCombatant(dummyShadow, 'shadow', 'shadow_id', [], 'RAID');
    // baseAtk 33 * SR 1.6 * Raid 1.1 * 10 = 33 * 1.6 * 11 = 580.8 -> 580
    const expectedRaidAtk = Math.floor(33 * 1.6 * 1.1 * 10);
    if (raidShadow.attack === expectedRaidAtk) {
        console.log(`✅ Shadow Raid Bias (1.1x) matched: ${raidShadow.attack}`);
    } else {
        console.error(`❌ Shadow Raid Bias FAIL: Expected ${expectedRaidAtk}, got ${raidShadow.attack}`);
        failures++;
    }

    // 3. Test Level Cap & XP Banking
    console.log('\n--- 3. Level Cap & XP Banking ---');
    const cappedUser = {
        level: 30,
        xp: 0,
        bankedXp: 0,
        attributePoints: 0
    };

    const xpGained = 5000;
    const levelUpResult = checkPlayerLevelUp(cappedUser, xpGained);
    if (cappedUser.level === 30 && cappedUser.bankedXp === 5000) {
        console.log(`✅ Level 30 Cap Enforced. XP Banked: ${cappedUser.bankedXp}`);
    } else {
        console.error(`❌ Level Cap FAIL: Level ${cappedUser.level}, Banked XP ${cappedUser.bankedXp}`);
        failures++;
    }

    // 4. Test Damage Formula Scalar (2200)
    console.log('\n--- 4. Damage Scalar (2200) ---');
    // Formula: ((baseAtkConstant / def) * (atk / 2.9) + (2200 / def)) / 3
    const atk = { attack: 1000, baseAtkConstant: 1000, element: 'FIRE', critPercent: 0, statusEffects: [] };
    const def = { defense: 500, element: 'FIRE', statusEffects: [] };

    const dmgResult = calculateDamage(atk, def);
    // ((1000 / 500) * (1000 / 2.9) + (2200 / 500)) / 3
    // (2 * 344.82 + 4.4) / 3 = (689.64 + 4.4) / 3 = 694.04 / 3 = 231.34 => 231
    const expectedDmg = 231;
    if (Math.abs(dmgResult.damage - expectedDmg) <= 2) {
        console.log(`✅ Damage Scalar (2200) producing expected values: ${dmgResult.damage}`);
    } else {
        console.error(`❌ Damage Scalar FAIL: Got ${dmgResult.damage}, expected ${expectedDmg}`);
        failures++;
    }

    console.log('\n--- Verification Summary ---');
    if (failures === 0) {
        console.log('🎉 ALL TESTS PASSED! Antigravity Core v1.2 is stable.');
        process.exit(0);
    } else {
        console.error(`🛑 ${failures} TESTS FAILED. Please check the logs.`);
        process.exit(1);
    }
}

verify().catch(err => {
    console.error('Unhandled Rejection at verify():', err);
    process.exit(1);
});
