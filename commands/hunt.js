const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, MessageFlags } = require('discord.js');
const Monster = require('../models/Monster');
const { simulateBattle } = require('../services/battleService');
const { calculateBattleRewards } = require('../services/rewardService');
const { createHuntPrepEmbed, createBattleEmbed, createHuntResultEmbed, createErrorEmbed } = require('../utils/embedBuilder');
const { getCooldownMinutes, getCooldownStatus, checkDailyLimit, needsDailyReset, performDailyReset } = require('../services/cooldownService');
const { checkHunterLevelUp, checkPlayerLevelUp } = require('../services/userService');
const CONSTANTS = require('../utils/constants');

module.exports = {
    name: 'hunt',
    description: 'Start a hunt against a random monster',
    slashData: new SlashCommandBuilder()
        .setName('hunt')
        .setDescription('Start a hunt against a random monster'),

    async execute(ctx) {
        const { userId, dbUser, reply, input } = ctx;

        // Check and perform daily reset if needed
        if (needsDailyReset(dbUser)) {
            performDailyReset(dbUser);
        }

        const activeHunter = dbUser.hunters.find(h => h.hunterId === dbUser.activeHunterId) || dbUser.hunters[0];
        if (!activeHunter) {
            return reply({ embeds: [createErrorEmbed('You don\'t have an active hunter! Use `/start` first.')], ephemeral: true });
        }

        // 1. Validations
        const cooldown = getCooldownStatus(activeHunter);
        if (cooldown.onCooldown) {
            return reply({
                embeds: [createErrorEmbed(`⏳ **${activeHunter.name}** is exhausted! Try again in **${cooldown.remainingMinutes}m**.`)],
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

        // 2. Pre-Battle Phase
        const getRandomMonster = async (playerLevel) => {
            const monsters = await Monster.find({
                minPlayerLevel: { $lte: playerLevel }
            });

            const available = monsters.filter(m => !m.maxPlayerLevel || playerLevel <= m.maxPlayerLevel);
            const selected = available.length > 0
                ? available[Math.floor(Math.random() * available.length)]
                : await Monster.findOne();

            return {
                mobId: selected.mobId,
                name: selected.name,
                type: selected.type,
                maxHp: selected.baseHp,
                attack: selected.baseAtk,
                defense: selected.baseDef,
                speed: selected.baseSpeed,
                specialPower: selected.baseSpecialPower,
                specialAbility: selected.specialAbility,
                emoji: selected.emoji,
                level: selected.minPlayerLevel
            };
        };

        let monster = await getRandomMonster(dbUser.level);

        const sendPrep = async () => {
            const embed = createHuntPrepEmbed(activeHunter, monster);
            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('start').setLabel('⚔️ START').setStyle(ButtonStyle.Success),
                new ButtonBuilder().setCustomId('flee').setLabel('👟 FLEE').setStyle(ButtonStyle.Secondary),
                new ButtonBuilder().setCustomId('reroll').setLabel(`🎲 REROLL (${CONSTANTS.COOLDOWNS.REROLL_COST}g)`).setStyle(ButtonStyle.Primary)
            );
            return await reply({ embeds: [embed], components: [row] });
        };

        const response = await sendPrep();
        const collector = response.createMessageComponentCollector({
            componentType: ComponentType.Button,
            time: CONSTANTS.TIMEOUTS.BATTLE_PREP
        });

        collector.on('collect', async i => {
            if (i.user.id !== userId) return i.reply({ content: 'Hostile takeover? Start your own hunt!', flags: [MessageFlags.Ephemeral] });

            if (i.customId === 'flee') {
                await i.update({ content: '💨 You fled the battle safely.', embeds: [], components: [] });
                return collector.stop();
            }

            if (i.customId === 'reroll') {
                if (dbUser.gold < CONSTANTS.COOLDOWNS.REROLL_COST) {
                    return i.reply({ content: '❌ Not enough gold to reroll!', flags: [MessageFlags.Ephemeral] });
                }
                dbUser.gold -= CONSTANTS.COOLDOWNS.REROLL_COST;
                monster = await getRandomMonster(dbUser.level);
                await i.update({ embeds: [createHuntPrepEmbed(activeHunter, monster)] });
                return;
            }

            if (i.customId === 'start') {
                try {
                    await i.update({ components: [] });
                    collector.stop();

                    const battleResult = simulateBattle(activeHunter, monster);

                    await response.edit({ content: '🔄 *Preparing for combat...*', embeds: [] });
                    await new Promise(resolve => setTimeout(resolve, CONSTANTS.TIMEOUTS.PREP_DELAY));

                    for (let t = 0; t < battleResult.log.length; t++) {
                        const turnData = battleResult.log[t];
                        const battleEmbed = createBattleEmbed(turnData, activeHunter, monster);
                        await response.edit({ content: '', embeds: [battleEmbed] });
                        if (t < battleResult.log.length - 1) {
                            await new Promise(resolve => setTimeout(resolve, CONSTANTS.TIMEOUTS.TURN_DELAY));
                        }
                    }

                    const isWin = battleResult.winner === 'hunter';
                    const rewards = calculateBattleRewards(monster.level, isWin ? 'win' : 'loss');

                    dbUser.gold += rewards.gold;
                    dbUser.xp += rewards.xp;
                    dbUser.dailyHuntsUsed = (dbUser.dailyHuntsUsed || 0) + 1;
                    if (isWin) dbUser.totalWins = (dbUser.totalWins || 0) + 1; else dbUser.totalLosses = (dbUser.totalLosses || 0) + 1;

                    const hIndex = dbUser.hunters.findIndex(h => h.hunterId === activeHunter.hunterId);
                    if (hIndex !== -1) {
                        const hunter = dbUser.hunters[hIndex];
                        hunter.xp += rewards.xp;
                        hunter.totalHunts = (hunter.totalHunts || 0) + 1;
                        if (isWin) hunter.wins = (hunter.wins || 0) + 1; else hunter.losses = (hunter.losses || 0) + 1;

                        const hunterLevelUp = checkHunterLevelUp(hunter);
                        if (hunterLevelUp.levelUpCount > 0) {
                            console.log(`Hunter ${hunter.name} leveled up ${hunterLevelUp.levelUpCount} time(s)!`);
                        }

                        const cooldownMins = getCooldownMinutes(hunter.consecutiveHunts || 0);
                        hunter.cooldownUntil = new Date(Date.now() + cooldownMins * 60000);
                        hunter.consecutiveHunts = (hunter.consecutiveHunts || 0) + 1;
                    }

                    // Check for player level-up
                    const playerLevelUp = checkPlayerLevelUp(dbUser);
                    if (playerLevelUp.levelUpCount > 0) {
                        console.log(`Player leveled up ${playerLevelUp.levelUpCount} time(s)! Now level ${dbUser.level}`);
                    }

                    await dbUser.save();

                    const resultEmbed = createHuntResultEmbed(
                        battleResult.winner,
                        rewards,
                        { ...activeHunter.toObject(), hp: battleResult.finalStats.hunter.hp },
                        monster
                    );

                    await response.edit({ embeds: [resultEmbed] });

                } catch (error) {
                    console.error('Hunt Command Error:', error);
                    try {
                        await i.followUp({ content: '⚠️ An error occurred while processing your hunt rewards.', flags: [MessageFlags.Ephemeral] });
                    } catch (e) { }
                }
            }
        });

        collector.on('end', (collected, reason) => {
            if (reason === 'time') {
                response.edit({ content: '⏱️ Hunt preparation timed out.', components: [], embeds: [] }).catch(() => { });
            }
        });
    }
};
