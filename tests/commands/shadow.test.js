const shadowCommand = require('../../src/commands/shadow');

describe('shadow command', () => {
    it('should define a shadow command', () => {
        expect(shadowCommand).toBeDefined();
        expect(shadowCommand.name).toBe('shadow');
    });
});
