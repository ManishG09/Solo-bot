const User = require('../models/User');
const CONSTANTS = require('../utils/constants');

/**
 * Tutorial Service
 * Manages tutorial state, progression, and rewards
 */

const STEPS = CONSTANTS.TUTORIAL.STEPS;

/**
 * Get the current tutorial state for a user
 * @param {string} userId - Discord user ID
 * @returns {Promise<Object>} - Tutorial state object
 */
const getTutorialState = async (userId) => {
    const user = await User.findOne({ userId });
    if (!user) return null;

    return {
        step: user.tutorialStep,
        completed: user.tutorialCompleted,
        systemAwakened: user.systemAwakened,
        startedAt: user.tutorialStartedAt
    };
};

/**
 * Advance the tutorial to the next step
 * @param {string} userId - Discord user ID
 * @param {string} newStep - The step to advance to
 * @returns {Promise<Object>} - Updated user document
 */
const advanceTutorialStep = async (userId, newStep) => {
    const updateData = { tutorialStep: newStep };

    // Mark as complete if reaching the complete step
    if (newStep === STEPS.COMPLETE) {
        updateData.tutorialCompleted = true;
    }

    // Track system awakening
    if (newStep === STEPS.SYSTEM_AWAKENED) {
        updateData.systemAwakened = true;
    }

    return await User.findOneAndUpdate(
        { userId },
        { $set: updateData },
        { new: true }
    );
};

/**
 * Skip the tutorial and award starter pack
 * @param {Object} dbUser - User document
 * @returns {Promise<Object>} - Updated user document
 */
const skipTutorial = async (dbUser) => {
    const starterPack = CONSTANTS.TUTORIAL.STARTER_PACK;

    dbUser.tutorialStep = STEPS.COMPLETE;
    dbUser.tutorialCompleted = true;
    dbUser.gold += starterPack.GOLD;
    dbUser.gateKeys += starterPack.GATE_KEYS;
    dbUser.systemAwakened = true;
    dbUser.licenseIssuedAt = new Date();

    await dbUser.save();
    return dbUser;
};

/**
 * Award the starter pack during tutorial
 * @param {Object} dbUser - User document
 * @returns {Promise<Object>} - Updated user document
 */
const awardStarterPack = async (dbUser, shouldSave = true) => {
    const starterPack = CONSTANTS.TUTORIAL.STARTER_PACK;

    dbUser.gold += starterPack.GOLD;
    dbUser.gateKeys += starterPack.GATE_KEYS;
    dbUser.licenseIssuedAt = new Date();

    if (shouldSave) {
        await dbUser.save();
    }
    return dbUser;
};

/**
 * Award training battle rewards
 * @param {Object} dbUser - User document
 * @returns {Promise<Object>} - Updated user with rewards
 */
const awardTrainingRewards = async (dbUser) => {
    const rewards = CONSTANTS.TUTORIAL.REWARDS;

    dbUser.xp += rewards.TRAINING_XP;
    dbUser.gold += rewards.TRAINING_GOLD;
    dbUser.gateKeys += rewards.TRAINING_KEYS;

    await dbUser.save();
    return { xp: rewards.TRAINING_XP, gold: rewards.TRAINING_GOLD, keys: rewards.TRAINING_KEYS };
};

/**
 * Create the tutorial training battle enemy
 * @returns {Object} - Training enemy object
 */
const createTrainingEnemy = () => {
    return { ...CONSTANTS.TUTORIAL.TRAINING_ENEMY };
};

/**
 * Roll a random Association rank based on weights
 * @returns {string} - Rank letter (E-S)
 */
const rollAssociationRank = () => {
    const weights = CONSTANTS.ASSOCIATION.RANK_WEIGHTS;
    const rand = Math.random();
    let cumulative = 0;

    for (const [rank, weight] of Object.entries(weights)) {
        cumulative += weight;
        if (rand < cumulative) {
            return rank;
        }
    }
    return 'F'; // Fallback
};

/**
 * Apply class modifiers to hunter base stats
 * @param {Object} hunterStats - Base hunter stats
 * @param {string} className - Selected class name
 * @returns {Object} - Modified stats
 */
const applyClassModifiers = (hunterStats, className) => {
    const classData = CONSTANTS.CLASSES[className] || CONSTANTS.CLASSES.Fighter;

    return {
        ...hunterStats,
        maxHp: Math.floor((hunterStats.maxHp || 100) * (classData.hp || 1)),
        attack: Math.floor((hunterStats.attack || 15) * (classData.attack || 1)),
        defense: Math.floor((hunterStats.defense || 5) * (classData.defense || 1)),
        speed: Math.floor((hunterStats.speed || 15) * (classData.speed || 1))
    };
};

/**
 * Check if user should trigger System awakening (at Level 3)
 * @param {Object} dbUser - User document
 * @returns {boolean} - True if should trigger awakening
 */
const checkSystemAwakening = (dbUser) => {
    return dbUser.level >= CONSTANTS.ARISE.UNLOCK_LEVEL && !dbUser.systemAwakened;
};

/**
 * Attempt to arise a shadow from defeated enemy
 * @param {Object} dbUser - User document
 * @param {Object} enemy - Defeated enemy data
 * @param {boolean} isFirstArise - If this is the first arise attempt
 * @returns {Promise<Object>} - Result { success, shadow }
 */
const attemptArise = async (dbUser, enemy, isFirstArise = false) => {
    // First arise is guaranteed success
    let successRate = CONSTANTS.ARISE.BASE_SUCCESS_RATE;
    if (isFirstArise && CONSTANTS.ARISE.FIRST_ARISE_GUARANTEED) {
        successRate = 1.0;
    }

    const success = Math.random() < successRate;

    if (success) {
        const shadow = {
            shadowId: Date.now(),
            name: enemy.name,
            rarity: 'Common',
            hp: Math.floor(enemy.hp * CONSTANTS.ARISE.SHADOW_HP_RATIO),
            attack: enemy.attack,
            defense: enemy.defense,
            acquiredAt: new Date()
        };

        dbUser.shadows.push(shadow);
        dbUser.reputation += CONSTANTS.REPUTATION.GAINS.ARISE_SUCCESS;
        await dbUser.save();

        return { success: true, shadow };
    }

    return { success: false, shadow: null };
};

/**
 * Get rank-specific examiner dialogue
 * @param {string} rank - Association rank
 * @returns {Object} - Dialogue object with title and description
 */
const getExaminerDialogue = (rank) => {
    const dialogues = {
        E: {
            title: 'E-Rank Assessment',
            reaction: '"E-rank... that\'s the lowest tier.\n\nYou\'ll struggle with even basic gates. Most E-rank hunters work support roles or retire early.\n\nBut everyone starts somewhere. Work hard and maybe you\'ll rank up."'
        },
        D: {
            title: 'D-Rank Assessment',
            reaction: '"D-rank. Below average, but serviceable.\n\nWith training, you could handle low-level gates safely.\n\nMany hunters stay D-rank their entire careers. It\'s respectable work."'
        },
        C: {
            title: 'C-Rank Assessment',
            reaction: '"C-rank. Right in the middle.\n\nYou\'re qualified for most standard gate-clearing operations.\n\nThis is the most common rank. Solid, dependable hunters."'
        },
        B: {
            title: 'B-Rank Assessment',
            reaction: '"B-rank! That\'s impressive.\n\nYou\'re in the top 30% of all hunters. Guilds will be interested in recruiting you.\n\nYou have real potential here."'
        },
        A: {
            title: 'A-Rank Assessment',
            reaction: '"A-rank?! Outstanding!\n\nOnly 10% of hunters reach this level. You\'re elite-class material.\n\nThe Association will be watching your career closely. We expect great things from you."'
        },
        S: {
            title: 'S-Rank Assessment',
            reaction: '"S-rank... impossible!\n\nThe measurement stone has never shown a reading this high!\n\nYou\'re a once-in-a-generation talent. A natural-born warrior.\n\nThis... this changes everything. You could be a National Level Hunter someday."'
        }
    };

    return dialogues[rank] || dialogues.E;
};

/**
 * Get stars display for a rank
 * @param {string} rank - Association rank
 * @returns {string} - Star emojis
 */
const getRankStars = (rank) => {
    const count = CONSTANTS.ASSOCIATION.RANK_STARS[rank] ?? 0;
    return '*'.repeat(count);
};

module.exports = {
    STEPS,
    getTutorialState,
    advanceTutorialStep,
    skipTutorial,
    awardStarterPack,
    awardTrainingRewards,
    createTrainingEnemy,
    rollAssociationRank,
    applyClassModifiers,
    checkSystemAwakening,
    attemptArise,
    getExaminerDialogue,
    getRankStars
};
