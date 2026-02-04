const CONSTANTS = require('../utils/constants');

const rollShadowFromPack = () => {
    const { RATES, POOL } = CONSTANTS.SHADOW_PACK;
    const rand = Math.random();
    let rarity = 'Common';
    let cumulative = 0;

    for (const [key, weight] of Object.entries(RATES)) {
        cumulative += weight;
        if (rand < cumulative) {
            rarity = key;
            break;
        }
    }

    const names = POOL[rarity] || [];
    const name = names[Math.floor(Math.random() * names.length)] || 'Unknown Shadow';

    return { name, rarity };
};

module.exports = { rollShadowFromPack };
