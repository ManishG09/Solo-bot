const { getDungeonBreakOutcome } = require('../../src/services/dungeonBreakService');

describe('dungeonBreakService', () => {
    it('should mark dungeon break outcomes as arise eligible', () => {
        const result = getDungeonBreakOutcome('E');
        if (result.isDungeonBreak) {
            expect(result.ariseEligible).toBe(true);
        }
    });
});
