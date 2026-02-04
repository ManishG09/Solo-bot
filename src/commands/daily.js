const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const CONSTANTS = require('../utils/constants');
const SystemUI = require('../services/systemUI');
const { checkPlayerLevelUp } = require('../services/userService');

module.exports = {
    name: 'daily',
    description: 'View and claim your daily quest',
    slashData: new SlashCommandBuilder()
        .setName('daily')
        .setDescription('View and claim your daily quest'),

    async execute(ctx) {
        const { dbUser, reply } = ctx;

        // Check if quest exists and is valid
        const now = new Date();
        const questExpired = !dbUser.dailyQuest || !dbUser.dailyQuest.issuedAt || now > new Date(dbUser.dailyQuest.expiresAt);

        // Create new quest if  needed
        if (questExpired) {
            createNewQuest(dbUser);
            await dbUser.save();
        }

        const quest = dbUser.dailyQuest;
        const allTasksComplete = quest.tasks.every(t => t.completed);
        const timeRemaining = Math.max(0, new Date(quest.expiresAt) - now);
        const hoursLeft = Math.floor(timeRemaining / (1000 * 60 * 60));
        const minutesLeft = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));

        // If already claimed
        if (quest.claimed) {
            const nextQuestTime = new Date(quest.expiresAt);
            const timeToNext = Math.max(0, nextQuestTime - now);
            const hoursToNext = Math.floor(timeToNext / (1000 * 60 * 60));
            const minutesToNext = Math.floor((timeToNext % (1000 * 60 * 60)) / (1000 * 60));

            const embed = SystemUI.createSystemEmbed(
                '✅ Daily Quest Complete',
                `You've already claimed today's rewards!\n\n**Next Quest:** ${hoursToNext}h ${minutesToNext}m`,
                'SUCCESS_GREEN'
            );

            return reply({ embeds: [embed], ephemeral: true });
        }

        // Build quest embed
        const embed = new EmbedBuilder()
            .setColor(SystemUI.COLORS.SHADOW_PURPLE)
            .setTitle('📋 DAILY QUEST')
            .setDescription(`⏰ **Time Remaining:** ${hoursLeft}h ${minutesLeft}m`);

        // Show  tasks with  progress
        let tasksText = '';
        quest.tasks.forEach(task => {
            const emoji = task.completed ? '✅' : '⚔️';
            const icon = getTaskIcon(task.id);
            tasksText += `${emoji} ${icon} ${task.description} (${task.progress}/${task.target})\n`;
        });

        embed.addFields({ name: 'Tasks', value: tasksText, inline: false });

        // Calculate Rank-scaled rewards (v1.2)
        const rank = dbUser.associationRank || 'F';
        const multiplier = CONSTANTS.PROGRESSION.DAILY_REWARDS_MULTIPLIER[rank] || 1.0;
        const rankIndex = ['F', 'E', 'D', 'C', 'B', 'A', 'S'].indexOf(rank);

        const currentRewards = {
            gold: Math.floor(CONSTANTS.DAILY_QUEST.REWARDS.GOLD * multiplier),
            xp: Math.floor(CONSTANTS.DAILY_QUEST.REWARDS.XP * multiplier),
            keys: 2 + Math.floor(rankIndex / 2),
            essence: Math.floor(50 * multiplier) // Scaling the 50 base essence
        };

        embed.addFields({
            name: '💰 Rewards',
            value: `[${rank}-Rank] • ${currentRewards.gold} Gold • ${currentRewards.xp} XP • ${currentRewards.keys} Keys`,
            inline: false
        });

        // Show claim button if all done
        if (allTasksComplete) {
            embed.setDescription(`✨ **ALL TASKS COMPLETE!** ✨\n⏰ Claim before: ${hoursLeft}h ${minutesLeft}m`);

            const button = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('daily_claim')
                    .setLabel('🎁 CLAIM REWARDS')
                    .setStyle(ButtonStyle.Success)
            );

            const response = await reply({ embeds: [embed], components: [button] });

            // Handle claim button
            const collector = response.createMessageComponentCollector({ time: 60000 });

            collector.on('collect', async i => {
                if (i.user.id !== ctx.userId) {
                    return i.reply({ content: 'Not your quest!', ephemeral: true });
                }

                if (i.customId === 'daily_claim') {
                    // Double check not claimed
                    if (dbUser.dailyQuest.claimed) {
                        return i.update({ content: 'Already claimed!', embeds: [], components: [] });
                    }

                    // Give rewards (v1.2 Scaled)
                    const rank = dbUser.associationRank || 'F';
                    const multiplier = CONSTANTS.PROGRESSION.DAILY_REWARDS_MULTIPLIER[rank] || 1.0;
                    const rankIndex = ['F', 'E', 'D', 'C', 'B', 'A', 'S'].indexOf(rank);

                    const finalRewards = {
                        gold: Math.floor(CONSTANTS.DAILY_QUEST.REWARDS.GOLD * multiplier),
                        xp: Math.floor(CONSTANTS.DAILY_QUEST.REWARDS.XP * multiplier),
                        keys: 2 + Math.floor(rankIndex / 2),
                        essence: Math.floor(50 * multiplier)
                    };

                    dbUser.gold += finalRewards.gold;
                    dbUser.gateKeys = (dbUser.gateKeys || 0) + finalRewards.keys;
                    dbUser.essenceStones = (dbUser.essenceStones || 0) + finalRewards.essence;
                    dbUser.dailyQuest.claimed = true;
                    dbUser.dailyQuest.completedAt = new Date();

                    // Handle XP and Level Cap (Banking)
                    const levelUp = checkPlayerLevelUp(dbUser, finalRewards.xp);

                    await dbUser.save();

                    const claimEmbed = SystemUI.createSystemEmbed(
                        '🎉 DAILY QUEST COMPLETE',
                        `**Rank:** ${rank}-Rank (${multiplier}x rewards)\n\n` +
                        `**You claimed:**\n💰 +${finalRewards.gold.toLocaleString()} Gold\n` +
                        `✨ +${finalRewards.xp} XP${levelUp.capped ? ' (Banked)' : ''}\n` +
                        `🔑 +${finalRewards.keys} Gate Keys\n` +
                        `💎 +${finalRewards.essence} Essence Stones`,
                        'SUCCESS_GREEN'
                    );

                    if (levelUp.levelUpCount > 0) {
                        const totalAP = levelUp.levelUpCount * 5;
                        claimEmbed.addFields({ name: '🎉 LEVEL UP!', value: `You reached **Level ${dbUser.level}**!\n✨ Gained **${totalAP}** Attribute Points!` });
                    } else if (levelUp.capped) {
                        claimEmbed.addFields({ name: '🔒 BANKED XP', value: `Your total banked XP is now **${dbUser.bankedXp.toLocaleString()}**.` });
                    }

                    await i.update({ embeds: [claimEmbed], components: [] });
                }
            });
        } else {
            embed.setFooter({ text: 'Keep playing to complete your quest!' });
            return reply({ embeds: [embed], ephemeral: true });
        }
    }
};

function createNewQuest(user) {
    const tasks = CONSTANTS.DAILY_QUEST.TASKS.map(t => ({
        id: t.id,
        description: t.description,
        target: t.target,
        progress: 0,
        completed: false
    }));

    const now = new Date();
    const expiresAt = new Date(now.getTime() + CONSTANTS.DAILY_QUEST.DURATION_HOURS * 60 * 60 * 1000);

    user.dailyQuest = {
        issuedAt: now,
        expiresAt: expiresAt,
        tasks: tasks,
        claimed: false
    };
}

function getTaskIcon(taskId) {
    const icons = {
        'hunts': '🎯',
        'wins': '⚔️',
        'gates': '🚪'
    };
    return icons[taskId] || '📌';
}
