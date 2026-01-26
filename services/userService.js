const User = require('../models/User');
const Hunter = require('../models/Hunter');

/**
 * User Service
 * Handles registration, onboarding, and profile management.
 */

/**
 * Rolls a random hunter based on rarity weights.
 * Common: 70%, Rare: 25%, Epic: 5%
 * @returns {Promise<Object>} - A random hunter template
 */
const rollHunter = async (customWeights = null) => {
    const weights = customWeights || { 'Common': 0.70, 'Rare': 0.25, 'Epic': 0.05 };
    const rand = Math.random();

    let rolledRarity = 'Common';
    if (rand < weights.Epic) {
        rolledRarity = 'Epic';
    } else if (rand < weights.Epic + weights.Rare) {
        rolledRarity = 'Rare';
    }

    // Placeholder: In a real environment, we query the Hunter templates.
    // Since .env is not set, we'll return a placeholder if DB is not connected.
    try {
        const templates = await Hunter.find({ rarity: rolledRarity });
        if (templates && templates.length > 0) {
            return templates[Math.floor(Math.random() * templates.length)];
        }
    } catch (error) {
        console.warn('DB not connected, using placeholder for hunter roll.');
    }

    // Fallback placeholder data if DB is unavailable
    return {
        hunterId: `placeholder_${rolledRarity.toLowerCase()}`,
        name: `Starter ${rolledRarity}`,
        rarity: rolledRarity,
        type: 'Nature',
        baseHp: 100,
        baseAtk: 15,
        baseDef: 5,
        baseSpeed: 15,
        baseSpecialPower: 20,
        emoji: '👤'
    };
};

/**
 * Automatically registers a user if they don't exist.
 * @param {Object} discordUser - The Discord user object (id, username)
 * @returns {Promise<Object>} - The user document and whether they were newly created
 */
const autoRegister = async (discordUser) => {
    try {
        let user = await User.findOne({ userId: discordUser.id });
        let isNew = false;

        if (!user) {
            isNew = true;
            const starterTemplate = await rollHunter();

            user = new User({
                userId: discordUser.id,
                username: discordUser.username,
                level: 1,
                xp: 0,
                gold: 100,
                isNewPlayer: true,
                newPlayerExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
                tutorialCompleted: false,
                activeHunterId: starterTemplate.hunterId,
                hunters: [{
                    hunterId: starterTemplate.hunterId,
                    name: starterTemplate.name,
                    rarity: starterTemplate.rarity,
                    type: starterTemplate.type,
                    level: 1,
                    xp: 0,
                    maxHp: starterTemplate.baseHp,
                    attack: starterTemplate.baseAtk,
                    defense: starterTemplate.baseDef,
                    speed: starterTemplate.baseSpeed,
                    specialPower: starterTemplate.baseSpecialPower,
                    acquiredAt: new Date()
                }]
            });

            // Placeholder: Don't save if DB is missing
            if (User.db.readyState === 1) {
                await user.save();
            } else {
                console.warn('DB not connected, skipping user save in autoRegister.');
            }
        }

        return { user, isNew };
    } catch (error) {
        console.error('Error in autoRegister:', error);
        throw error;
    }
};

module.exports = {
    autoRegister,
    rollHunter
};
