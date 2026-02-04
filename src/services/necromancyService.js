const Shadow = require('../models/Shadow');
const SystemUI = require('./systemUI');
const { EmbedBuilder } = require('discord.js');

/**
 * Necromancy Service
 * Handles Shadow Extraction logic.
 */

const EXTRACT_CHANCE = {
    'Common': 0.70, // Mob extraction chance? Or fixed? Blueprint says "3 chances". 
    // Usually probability depends on mob rank vs player stat, but for MVP we'll simplify.
    // Let's use a base chance modified by INT stat.
    BASE: 0.40
};

const SHADOW_RANKS = {
    1: 'Normal',
    10: 'Elite',
    20: 'Knight',
    40: 'Commander',
    50: 'Marshal'
};

const calculateExtractionChance = (user, mobLevel) => {
    // Base 40%
    let chance = EXTRACT_CHANCE.BASE;

    // +1% per 5 INT
    chance += (user.stats.intelligence / 500);

    // Level Gap Penalty/Bonus
    const levelDiff = user.level - mobLevel;
    chance += (levelDiff * 0.02);

    // Clamp between 5% and 95%
    return Math.max(0.05, Math.min(0.95, chance));
};

const attemptExtraction = async (user) => {
    if (!user.lastKilled || !user.lastKilled.mobId) {
        return { success: false, reason: 'NO_CORPSE' };
    }

    if (user.lastKilled.attempts <= 0) {
        return { success: false, reason: 'NO_ATTEMPTS' };
    }

    // Check expiration (optional, say 5 mins)
    const timeDiff = Date.now() - new Date(user.lastKilled.timestamp).getTime();
    if (timeDiff > 5 * 60 * 1000) {
        return { success: false, reason: 'EXPIRED' };
    }

    // Roll
    const chance = calculateExtractionChance(user, user.lastKilled.level);
    const roll = Math.random();

    user.lastKilled.attempts -= 1;
    await user.save();

    if (roll < chance) {
        // SUCCESS
        const shadow = new Shadow({
            ownerId: user.userId,
            originalName: user.lastKilled.name,
            shadowName: `Shadow ${user.lastKilled.name}`, // User can rename later
            rank: 'Normal', // Start at Normal
            level: user.lastKilled.level,
            xp: 0,
            stats: {
                hp: 100 + (user.lastKilled.level * 10),
                attack: 20 + (user.lastKilled.level * 2),
                defense: 10 + (user.lastKilled.level * 2),
                speed: 15 + (user.lastKilled.level * 1)
            }
        });
        await shadow.save();

        // Add to user's shadow summary for profile/quick-check
        user.shadows.push({
            shadowId: Date.now(), // Unique ID within the user's list
            name: shadow.shadowName,
            rarity: 'Common', // Starting rarity
            hp: shadow.stats.hp,
            attack: shadow.stats.attack,
            defense: shadow.stats.defense,
            acquiredAt: new Date()
        });

        // Clear corpse
        user.lastKilled = null;
        await user.save();

        return { success: true, shadow };
    } else {
        return { success: false, attemptsLeft: user.lastKilled.attempts, roll, required: chance };
    }
};

const canArise = (context) => {
    return Boolean(context?.isDungeonBreak);
};

const formatExtractionEmbed = (result, user) => {
    if (result.success) {
        return SystemUI.createSystemEmbed(
            '👻 Extraction Successful',
            SystemUI.createHeader('SHADOW SOLDIER ACQUIRED') +
            `\n\n**${result.shadow.originalName}** has risen.` +
            `\nRank: **${result.shadow.rank}**`,
            'SHADOW_PURPLE'
        );
    } else {
        const attemptsMsg = result.attemptsLeft > 0
            ? `You have **${result.attemptsLeft}** attempts remaining.`
            : 'The mana has dissipated. Extraction failed permanently.';

        return SystemUI.createSystemEmbed(
            '⚠️ Extraction Failed',
            `The shadow refused your call.\n${attemptsMsg}`,
            'WARNING_RED'
        );
    }
};

module.exports = {
    attemptExtraction,
    formatExtractionEmbed,
    canArise
};
