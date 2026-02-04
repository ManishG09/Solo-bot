const SystemUI = require('./systemUI');
const { EmbedBuilder } = require('discord.js');

/**
 * Penalty Service
 * Handles the "Survival Quest" logic.
 */

const PENALTY_DURATION_MINS = 240; // 4 hours in Penalty Zone

const enterPenaltyZone = async (user) => {
    // Determine end time
    const end = new Date(Date.now() + PENALTY_DURATION_MINS * 60000);

    // In a real DB we'd have a specific field, for MVP we can use a flag or metadata
    // Let's add it to metadata or assume schema flexibility
    // Or just return the data for the command to save

    // user.penaltyUntil = end; // Assumption: Field needs to exist or be added
    return end;
};

const createPenaltyEmbed = (user, timeRemainingMsg) => {
    return SystemUI.createSystemEmbed(
        '☣️ PENALTY ZONE ACTION',
        SystemUI.createHeader('SURVIVAL QUEST') +
        `\n\n**Goal**: Survive until the timer expires.\n**Time Remaining**: ${timeRemainingMsg}\n\n` +
        `*Giant Centipedes are crawling around you...*`,
        'WARNING_RED'
    );
};

module.exports = {
    enterPenaltyZone,
    createPenaltyEmbed
};
