const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } = require('discord.js');
const { checkRegistration } = require('../utils/validators');
const { createHuntPrepEmbed, createBattleEmbed, createHuntResultEmbed, createErrorEmbed } = require('../utils/embedBuilder');
const { getCooldownStatus, checkDailyLimit, getCooldownMinutes } = require('../services/cooldownService');
const { simulateBattle } = require('../services/battleService');
const { calculateBattleRewards } = require('../services/rewardService');
const Monster = require('../models/Monster');

module.exports = {
    name: 'hunt',
    description: 'Start a hunt against a random monster',
    slashData: new SlashCommandBuilder()
        .setName('hunt')
        .setDescription('Start a hunt against a random monster'),

    async execute(ctx) {
        const { userId, dbUser, reply, input } = ctx;

        // 1. Validations
        const cooldown = getCooldownStatus(dbUser);
        if (cooldown.onCooldown) {
            return reply({
                embeds: [createErrorEmbed(`⏳ You are exhausted! Try again in **${cooldown.remainingMinutes}m**.`)],
                ephemeral: true
            });
        }

        const daily = checkDailyLimit(dbUser);
        if (daily.limitReached) {
            return reply({
                embeds: [createErrorEmbed(`🚫 Daily hunt limit reached (**${daily.limit}/${daily.limit}**). Try again tomorrow!`)],
                ephemeral: true
            });
        }

        const activeHunter = dbUser.hunters.find(h => h.hunterId === dbUser.activeHunterId) || dbUser.hunters[0];
        if (!activeHunter) {
            return reply({ embeds: [createErrorEmbed('You don\'t have an active hunter! Use `/start` first.')], ephemeral: true });
        }

        // 2. Pre-Battle Phase
        const getRandomMonster = async (level) => {
            const monsters = await Monster.find({ level: { $gte: level - 1, $lte: level + 1 } });
            if (!monsters || monsters.length === 0) return await Monster.findOne(); // Fallback
            return monsters[Math.floor(Math.random() * monsters.length)];
        };

        let monster = await getRandomMonster(dbUser.level);

        const sendPrep = async () => {
            const embed = createHuntPrepEmbed(activeHunter, monster);
            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('start').setLabel('⚔️ START').setStyle(ButtonStyle.Success),
                new ButtonBuilder().setCustomId('flee').setLabel('👟 FLEE').setStyle(ButtonStyle.Secondary),
                new ButtonBuilder().setCustomId('reroll').setLabel('🎲 REROLL (50g)').setStyle(ButtonStyle.Primary)
            );
            return await reply({ embeds: [embed], components: [row] });
        };

        const response = await sendPrep();
        const collector = response.createMessageComponentCollector({ componentType: ComponentType.Button, time: 60000 });

        collector.on('collect', async i => {
            if (i.user.id !== userId) return i.reply({ content: 'Hostile takeover? Start your own hunt!', ephemeral: true });

            if (i.customId === 'flee') {
                await i.update({ content: '💨 You fled the battle safely.', embeds: [], components: [] });
                return collector.stop();
            }

            if (i.customId === 'reroll') {
                if (dbUser.gold < 50) return i.reply({ content: '❌ Not enough gold to reroll!', ephemeral: true });
                dbUser.gold -= 50;
                monster = await getRandomMonster(dbUser.level);
                await i.update({ embeds: [createHuntPrepEmbed(activeHunter, monster)] });
                return;
            }

            if (i.customId === 'start') {
                await i.update({ components: [] }); // Remove buttons
                collector.stop();

                // 3. Battle Loop
                const battleResult = simulateBattle(activeHunter, monster);
                let currentMessage = response;

                // Iterate through turns and update every 10s (simulated)
                for (let t = 0; t < battleResult.log.length; t++) {
                    const turnData = battleResult.log[t];
                    const battleEmbed = createBattleEmbed(turnData, activeHunter, monster);

                    await currentMessage.edit({ embeds: [battleEmbed] });

                    // Wait 3s between edits for UX (Spec says 10-15s but for MVP let's do 3s to feel fast)
                    if (t < battleResult.log.length - 1) {
                        await new Promise(resolve => setTimeout(resolve, 3000));
                    }
                }

                // 4. Rewards & Cooldown
                const rewards = calculateBattleRewards(monster.level, battleResult.winner);
                dbUser.gold += rewards.gold;
                dbUser.xp += rewards.xp;

                // Cooldown Logic
                const cooldownMins = getCooldownMinutes(dbUser.consecutiveHuntsCount || 0);
                dbUser.cooldownUntil = new Date(Date.now() + cooldownMins * 60000);
                dbUser.dailyHuntsCount += 1;
                dbUser.consecutiveHuntsCount = (dbUser.consecutiveHuntsCount || 0) + 1;

                // Level Up check (optional for now, but good to have)
                const xpNext = dbUser.level * 100;
                if (dbUser.xp >= xpNext) {
                    dbUser.level += 1;
                    dbUser.xp -= xpNext;
                }

                await dbUser.save();

                const resultEmbed = createHuntResultEmbed(battleResult.winner, rewards, { ...activeHunter, hp: battleResult.finalStats.hunter.hp }, monster);
                await currentMessage.edit({ embeds: [resultEmbed] });
            }
        });
    }
};
