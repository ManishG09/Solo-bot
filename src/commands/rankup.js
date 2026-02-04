const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const SystemUI = require('../services/systemUI');
const User = require('../models/User');
const CONSTANTS = require('../utils/constants');

module.exports = {
    name: 'rankup',
    description: 'Attempt to promote your Hunter Association Rank',
    slashData: new SlashCommandBuilder()
        .setName('rankup')
        .setDescription('Attempt to promote your Hunter Association Rank (E -> S)'),

    async execute(ctx) {
        const { reply, dbUser } = ctx;

        const currentRank = dbUser.associationRank || 'E';
        const ranks = ['E', 'D', 'C', 'B', 'A', 'S'];
        const currentIndex = ranks.indexOf(currentRank);

        if (currentIndex === -1 || currentIndex === ranks.length - 1) {
            return reply({
                embeds: [SystemUI.createSystemEmbed(
                    '🏆 Maximum Rank',
                    `You are already at the pinnacle of the Association (**${currentRank}-Rank**).\nThere are no further promotions available.`,
                    'SYSTEM_BLUE'
                )],
                ephemeral: true
            });
        }

        const nextRank = ranks[currentIndex + 1];

        // Requirements Config
        // Requirements: Level, Gold, Gates, Tower Floor
        const reqs = {
            'D': { level: 10, gold: 2000, gates: 5, floor: 5 },
            'C': { level: 20, gold: 8000, gates: 20, floor: 15 },
            'B': { level: 35, gold: 20000, gates: 50, floor: 30 },
            'A': { level: 50, gold: 50000, gates: 100, floor: 50 },
            'S': { level: 65, gold: 100000, gates: 200, floor: 75 }
        };

        const targetReq = reqs[nextRank];

        // Check Progress
        const checks = {
            level: dbUser.level >= targetReq.level,
            gold: dbUser.gold >= targetReq.gold,
            gates: dbUser.gatesCleared >= targetReq.gates,
            floor: (dbUser.towerFloor || 0) >= targetReq.floor
        };

        const allMet = Object.values(checks).every(v => v === true);

        if (allMet) {
            // Process Promotion
            dbUser.associationRank = nextRank;
            dbUser.gold -= targetReq.gold;
            dbUser.attributePoints = (dbUser.attributePoints || 0) + 50; // New AP Reward
            dbUser.reputation = (dbUser.reputation || 0) + 100; // Bonus Rep
            await dbUser.save();

            // Stat Caps info
            const caps = { 'D': 250, 'C': 500, 'B': 1000, 'A': 2000, 'S': 5000 };
            const nextCap = caps[nextRank] || 5000;

            const embed = new EmbedBuilder()
                .setColor('#FFD700') // Gold
                .setTitle(`🎉 PROMOTION SUCCESSFUL!`)
                .setDescription(`Congratulations, Hunter!\n\nYou have been promoted to **${nextRank}-Rank**!`)
                .addFields(
                    { name: '🎖️ New Title', value: `${nextRank}-Rank Hunter`, inline: true },
                    { name: '✨ Rank Rewards', value: `**+50** Attribute Points\n**+100** Reputation`, inline: true },
                    { name: '💰 Benefits', value: `+20% Daily Gold\n-5% Shop Prices`, inline: true },
                    { name: '🛡️ Stat Ceiling', value: `Up to **${nextCap}** total attributes`, inline: true },
                    { name: '📜 Fee Paid', value: `-${targetReq.gold} Gold`, inline: true }
                )
                .setImage('https://i.imgur.com/vHUPb9v.png');

            return reply({ embeds: [embed] });

        } else {
            // Requirements Breakdown
            const getProgressLine = (label, current, target) => {
                const ratio = Math.min(1, current / Math.max(1, target));
                let icon = '❌';
                if (ratio >= 1) icon = '✅';
                else if (ratio >= 0.5) icon = '🟡';

                return `${icon} **${label}**: ${current.toLocaleString()} / ${target.toLocaleString()}`;
            };

            const reqLines = [
                getProgressLine('Level', dbUser.level, targetReq.level),
                getProgressLine('Gold', dbUser.gold, targetReq.gold),
                getProgressLine('Gates Cleared', dbUser.gatesCleared || 0, targetReq.gates),
                getProgressLine('Tower Floor', dbUser.towerFloor || 0, targetReq.floor)
            ];

            // Readiness Assessment
            const totalProgress = (Math.min(1, dbUser.level / targetReq.level) +
                Math.min(1, dbUser.gold / (targetReq.gold || 1)) +
                Math.min(1, (dbUser.gatesCleared || 0) / (targetReq.gates || 1)) +
                Math.min(1, (dbUser.towerFloor || 0) / (targetReq.floor || 1))) / 4;

            let assessment = "The System finds you woefully unprepared for the trials ahead.";
            if (totalProgress >= 1.0) assessment = "You have surpassed the limits of your current rank.";
            else if (totalProgress >= 0.7) assessment = "The next rank is within your reach. One final push!";
            else if (totalProgress >= 0.3) assessment = "You are beginning to show promise, Hunter. Continue your training.";

            const lockEmbed = new EmbedBuilder()
                .setColor('#E74C3C')
                .setTitle(`🔒 Promotion Locked (${currentRank} ➔ ${nextRank})`)
                .setDescription(assessment)
                .addFields({ name: '📝 Requirements', value: reqLines.join('\n') });

            return reply({ embeds: [lockEmbed] });
        }
    }
};
