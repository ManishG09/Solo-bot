const { getShadowFragmentReward } = require('../../src/services/rewardService');

describe('rewardService shadow fragments', () => {
    it('should return 1-3 for single pulls', () => {
        for (let i = 0; i < 20; i += 1) {
            const value = getShadowFragmentReward('single');
            expect(value).toBeGreaterThanOrEqual(1);
            expect(value).toBeLessThanOrEqual(3);
        }
    });

    it('should return 10-30 for multi pulls', () => {
        for (let i = 0; i < 20; i += 1) {
            const value = getShadowFragmentReward('multi');
            expect(value).toBeGreaterThanOrEqual(10);
            expect(value).toBeLessThanOrEqual(30);
        }
    });
});
