const CONSTANTS = require('../src/utils/constants');

describe('CONSTANTS', () => {
    describe('RANKS', () => {
        it('should include F as the first rank', () => {
            expect(CONSTANTS.RANKS).toBeDefined();
            expect(CONSTANTS.RANKS[0]).toBe('F');
            expect(CONSTANTS.RANKS).toEqual(['F', 'E', 'D', 'C', 'B', 'A', 'S']);
        });
    });

    describe('STAMINA_BASE', () => {
        it('should have stamina values for all ranks including F', () => {
            expect(CONSTANTS.STAMINA_BASE).toBeDefined();
            expect(CONSTANTS.STAMINA_BASE.F).toBe(50);
            expect(CONSTANTS.STAMINA_BASE.E).toBe(60);
            expect(CONSTANTS.STAMINA_BASE.S).toBe(150);
        });
    });

    describe('RANK_REQUIREMENTS', () => {
        it('should have requirements for F to E rank-up', () => {
            expect(CONSTANTS.RANK_REQUIREMENTS).toBeDefined();
            expect(CONSTANTS.RANK_REQUIREMENTS['F']).toEqual({
                level: 5,
                gates: 5,
                tower: 5,
                gold: 1000
            });
        });
    });

describe('STAMINA_COSTS', () => {
    it('should have updated activity costs', () => {
        expect(CONSTANTS.STAMINA_COSTS).toBeDefined();
        expect(CONSTANTS.STAMINA_COSTS.HUNT).toBe(5);
        expect(CONSTANTS.STAMINA_COSTS.GATE_F).toBe(10);
        expect(CONSTANTS.STAMINA_COSTS.GATE_E).toBe(15);
        expect(CONSTANTS.STAMINA_COSTS.GATE_S).toBe(100);
        expect(CONSTANTS.STAMINA_COSTS.TOWER).toBe(3);
    });
});

describe('SHADOW FRAGMENTS', () => {
    it('should define fragment rewards and shadow pack cost', () => {
        expect(CONSTANTS.FRAGMENT_REWARDS).toBeDefined();
        expect(CONSTANTS.FRAGMENT_REWARDS.SINGLE_PULL).toEqual({ min: 1, max: 3 });
        expect(CONSTANTS.FRAGMENT_REWARDS.MULTI_PULL).toEqual({ min: 10, max: 30 });
        expect(CONSTANTS.SHADOW_PACK_COST).toBe(200);
    });
});
});
