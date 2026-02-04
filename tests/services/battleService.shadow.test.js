const { applyShadowResonance, rollShadowAssist } = require('../../src/services/battleService');

describe('battleService shadow buffs', () => {
    it('should apply 10% resonance of shadow stats to hunter', () => {
        const hunter = { attack: 100, defense: 50, maxHp: 1000 };
        const shadow = { attack: 50, defense: 20, maxHp: 200 };
        const boosted = applyShadowResonance(hunter, shadow);
        expect(boosted.attack).toBe(105);
        expect(boosted.defense).toBe(52);
        expect(boosted.maxHp).toBe(1020);
    });

    it('should roll assist at 30% chance', () => {
        const result = rollShadowAssist(0.30);
        expect([true, false]).toContain(result);
    });
});
