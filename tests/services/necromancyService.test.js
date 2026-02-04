const { canArise } = require('../../src/services/necromancyService');

describe('necromancyService', () => {
    it('should only allow arise from dungeon break', () => {
        expect(canArise({ isDungeonBreak: true })).toBe(true);
        expect(canArise({ isDungeonBreak: false })).toBe(false);
    });
});
