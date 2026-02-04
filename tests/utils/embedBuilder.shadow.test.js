const { createShadowPullEmbed } = require('../../src/utils/embedBuilder');

describe('embedBuilder shadow', () => {
    it('should build a shadow pull embed', () => {
        const embed = createShadowPullEmbed({ name: 'Goblin Soldier', rarity: 'Common' }, 50);
        expect(embed.data.title).toContain('Shadow Pull');
    });
});
