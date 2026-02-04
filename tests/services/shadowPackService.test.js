const { rollShadowFromPack } = require('../../src/services/shadowPackService');

describe('shadowPackService', () => {
    it('should return a shadow with rarity', () => {
        const shadow = rollShadowFromPack();
        expect(shadow).toHaveProperty('name');
        expect(shadow).toHaveProperty('rarity');
    });
});
