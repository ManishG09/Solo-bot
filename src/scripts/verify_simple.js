const { prepareCombatant } = require('../services/battleService');

console.log('Testing prepareCombatant...');
try {
    const dummyHunter = {
        name: 'Test', rarity: 'Common', jobClass: 'Fighter',
        str: 10, vit: 10, agi: 10, int: 10, per: 10,
        baseHp: 100, baseAtk: 10, baseDef: 10, baseSpeed: 10
    };
    const combatant = prepareCombatant(dummyHunter, 'hunter', 'test_id');
    console.log('Combatant prepared:', combatant.attack);
} catch (e) {
    console.error('Error:', e);
}
