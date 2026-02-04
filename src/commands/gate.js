const { SlashCommandBuilder, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, ComponentType, AttachmentBuilder } = require('discord.js');
const CONSTANTS = require('../utils/constants');
const gateService = require('../services/gateService');
const battleService = require('../services/battleService');
const { executeTurn } = require('../services/battleService');
const SystemUI = require('../services/systemUI');
const GateRun = require('../models/GateRun');
const Hunter = require('../models/Hunter');
const statCalculator = require('../utils/statCalculator');
const { getItemAttributeBonuses } = require('../services/itemService');

module.exports = {
    name: 'gate',
    data: new SlashCommandBuilder()
        .setName('gate')
        .setDescription('Enter a dimensional gate (Dungeon Crawl)'),

    async execute(ctx) {
        console.log('[Gate] Command Triggered');
        try {
            const { dbUser, isInteraction, user } = ctx;
            const input = ctx.input;

            // 1. Check for Active Run
            console.log('[Gate] Checking for active run...');
            const GateRun = require('../models/GateRun');
            let activeRun = await GateRun.findOne({ userId: dbUser._id, status: 'ACTIVE' });

            if (activeRun) {
                if (isInteraction) {
                    await ctx.input.editReply({ content: '🌀 Resuming active dungeon run...', components: [] });
                }
                return this.handleFloor(ctx, activeRun);
            }

            // 2. Gate Selection Logic (Level-based unlocks)
            const rankOrder = ['E', 'D', 'C', 'B', 'A', 'S'];
            const gateLevelReqs = { E: 1, D: 12, C: 20, B: 35, A: 50, S: 70 };

            const options = rankOrder.map(r => {
                const req = gateLevelReqs[r];
                const unlocked = (dbUser.level || 1) >= req;
                const lockText = unlocked ? '' : ' (LOCKED)';
                return {
                    label: `${r}-Rank Gate${lockText}`,
                    description: unlocked
                        ? `Floors: ${gateService.getGateConfig(r).floors}`
                        : `Unlock at Level ${req}`,
                    value: r
                };
            });

            const row = new ActionRowBuilder().addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId('gate_select_rank')
                    .setPlaceholder('Select Gate Difficulty')
                    .addOptions(options)
            );

            // Send Reply (Hybrid)
            let response;
            if (isInteraction) {
                response = await input.reply({
                    content: 'Select a Gate to enter:',
                    components: [row],
                    fetchReply: true
                });
            } else {
                response = await input.channel.send({
                    content: 'Select a Gate to enter:',
                    components: [row]
                });
            }

            const collector = response.createMessageComponentCollector({
                filter: i => i.user.id === user.id,
                time: 30000,
                max: 1
            });

            collector.on('collect', async i => {
                try {
                    await i.deferUpdate();
                    console.log('[Gate] Selection collected:', i.values[0]);
                    const selectedRank = i.values[0];
                    const config = gateService.getGateConfig(selectedRank);
                    const requiredLevel = gateLevelReqs[selectedRank] || 1;

                    if ((dbUser.level || 1) < requiredLevel) {
                        return i.update({ content: `❌ ${selectedRank}-Rank Gate is locked. Reach Level ${requiredLevel} to unlock.`, components: [] });
                    }

                    if (dbUser.energy < 5) {
                        return i.update({ content: '❌ Not enough energy! Need 5.', components: [] });
                    }

                    dbUser.energy -= 5;
                    await dbUser.save();

                    // --- FIX: Lookup Hunter Instance Correctly ---
                    const hunterInstance = dbUser.hunters.find(h => h.instanceId === dbUser.activeHunterId);
                    if (!hunterInstance) {
                        return i.update({ content: '❌ Active Hunter not found in your collection.', components: [] });
                    }

                    // Fetch Template using numeric hunterId
                    const activeHunter = await Hunter.findOne({ hunterId: hunterInstance.hunterId });
                    if (!activeHunter) {
                        return i.update({ content: '❌ Hunter template info not found.', components: [] });
                    }

                    // Merge Instance Stats onto Base Template for Calculation
                    const hunterForStats = { ...activeHunter.toObject(), ...hunterInstance };

                    // Calculate Bonuses & Stats
                    const itemBonuses = getItemAttributeBonuses(dbUser, hunterForStats.instanceId);
                    const stats = statCalculator.calculateCombatStats(hunterForStats, {
                        rarity: hunterForStats.rarity,
                        itemBonuses: itemBonuses,
                        entityType: 'HUNTER',
                        context: 'NORMAL' // Explicit context
                    });

                    // Create Persistent Run
                    activeRun = await gateService.createRun(
                        dbUser._id,
                        `${selectedRank}-${Date.now()}`,
                        selectedRank,
                        config.floors,
                        stats.maxHp, // Start Full
                        stats.maxHp
                    );

                    console.log('[Gate] Run Created:', activeRun._id);

                    // Link correct channel
                    activeRun.channelId = i.channelId;
                    await activeRun.save();

                    // Proceed
                    await i.editReply({ content: `🌀 **Gate ${selectedRank}** Opened! Entering...`, components: [] });
                    return this.handleFloor(ctx, activeRun);
                } catch (e) {
                    console.error('[Gate] Collector Error:', e);
                    try {
                        if (!i.replied && !i.deferred) await i.reply({ content: `Error: ${e.message}`, ephemeral: true });
                    } catch (err) { }
                }
            });
        } catch (error) {
            console.error('[Gate] Execute Error:', error);
            if (ctx.isInteraction) {
                if (!ctx.input.replied) await ctx.input.reply({ content: `❌ Error: ${error.message}`, ephemeral: true });
            } else {
                await ctx.input.channel.send(`❌ Error: ${error.message}`);
            }
        }
    },

    async handleFloor(ctx, run) {
        console.log(`[Gate] Handling Floor ${run.currentFloor}`);
        try {
            // Channel Resolution
            let channel = ctx.input.channel || ctx.input.guild?.channels.cache.get(run.channelId);

            const currentFloor = run.currentFloor;

            // 1. Floor Type Roll
            let floorType = 'NORMAL';
            if (currentFloor > 1 && currentFloor < run.maxFloors) {
                floorType = gateService.rollFloorType();
            }

            if (floorType === 'EVENT') {
                const eventType = gateService.rollDungeonEvent();
                return this.handleEvent(ctx, run, eventType, channel);
            }

            // 2. Determine Battle (Normal/Elite/Ominous)
            return this.handleBattle(ctx, run, channel, floorType);

            // Send Floor Start Message
            const entryLine = gateService.getDramaticLine('ENTRY');
            const startEmbed = new EmbedBuilder()
                .setTitle(`Floor ${currentFloor}/${run.maxFloors}: ${mob.name}`)
                .setDescription(`⚠️ **A wild ${mob.name} appears!**\n*${entryLine}*`)
                .setColor('Grey');

            const message = await channel.send({ embeds: [startEmbed] });
            run.messageId = message.id;
            run.channelId = channel.id;
            await run.save();

            await new Promise(r => setTimeout(r, CONSTANTS.TIMEOUTS.TURN_DELAY));

            return this.handleBattle(ctx, run, mob, message);
        } catch (e) {
            console.error('[Gate] handleFloor Error:', e);
            if (ctx.input.channel) ctx.input.channel.send(`❌ Gate Error (Floor ${run.currentFloor}): ${e.message}`);
        }
    },

    async handleEvent(ctx, run, eventType, channel) {
        try {
            const result = await gateService.resolveEvent(run, eventType);

            const eventEmbed = SystemUI.createSystemEmbed(
                `❓ Floor ${run.currentFloor} Event`,
                result.text,
                result.hpChange > 0 ? 'SUCCESS_GREEN' : (result.hpChange < 0 ? 'WARNING_RED' : 'SYSTEM_BLUE')
            );

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId(`gate_continue_${run._id}`).setLabel('Continue').setStyle(ButtonStyle.Primary)
            );

            const message = await channel.send({ embeds: [eventEmbed], components: [row] });

            const collector = message.createMessageComponentCollector({
                componentType: ComponentType.Button,
                time: 60000,
                max: 1
            });

            collector.on('collect', async i => {
                try {
                    if (i.user.id !== ctx.userId) return i.reply({ content: 'Not your run.', ephemeral: true });
                    await i.deferUpdate();
                    await i.editReply({ components: [] });
                    // AFTER EVENT: Proceed to the battle on the SAME floor
                    return this.handleBattle(ctx, run, channel, 'NORMAL');
                } catch (err) {
                    console.error('[Gate] Event Collector Error:', err);
                }
            });
        } catch (e) {
            console.error('[Gate] handleEvent Error:', e);
        }
    },

    async handleBattle(ctx, run, channel, floorType = 'NORMAL') {
        try {
            const { dbUser } = ctx;

            // 1. Load Hunter Data & Calculate Stats
            const hunterInstance = dbUser.hunters.find(h => h.instanceId === dbUser.activeHunterId);
            if (!hunterInstance) throw new Error('Active Hunter not found.');

            const hunterData = await Hunter.findOne({ hunterId: hunterInstance.hunterId });
            if (!hunterData) throw new Error('Hunter template missing.');

            const hunterForStats = { ...hunterData.toObject(), ...hunterInstance.toObject ? hunterInstance.toObject() : hunterInstance };
            const itemBonuses = getItemAttributeBonuses(dbUser, hunterInstance.instanceId);

            const hunterStats = statCalculator.calculateCombatStats(hunterForStats, {
                rarity: hunterForStats.rarity,
                ascension: hunterForStats.ascension || 0,
                itemBonuses,
                entityType: 'HUNTER',
                playerStats: dbUser.stats
            });

            // Mid-gate Dungeon Break check (forced)
            const DungeonBreakService = require('../services/dungeonBreakService');
            if (run.currentFloor < run.maxFloors && DungeonBreakService.shouldTrigger(run, true)) {
                const activeForBreak = {
                    ...hunterForStats,
                    attack: hunterStats.attack,
                    defense: hunterStats.defense,
                    speed: hunterStats.speed,
                    maxHp: hunterStats.maxHp,
                    specialPower: hunterStats.specialPower,
                    level: hunterForStats.level || 1
                };
                await DungeonBreakService.start(ctx, { run, activeHunter: activeForBreak });
                return;
            }

            // Apply floor-based risk/corruption increments
            if (floorType === 'ELITE') {
                run.riskLevel = (run.riskLevel || 0) + 1;
            }
            if (floorType === 'OMINOUS') {
                run.corruptionLevel = (run.corruptionLevel || 0) + 1;
            }
            await run.save();

            // 2. Generate Scaled Mob
            const mob = await gateService.generateGateEncounter(run.rank, run.currentFloor, run.gateId, hunterStats, {
                floorType,
                riskLevel: run.riskLevel || 0,
                corruptionLevel: run.corruptionLevel || 0
            });

            // 3. Start Battle Interaction Flow
            const startRow = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId(`gate_fight_${run._id}_${run.currentFloor}`)
                    .setLabel('⚔️ Start Fight')
                    .setStyle(ButtonStyle.Danger)
            );

            const startEmbed = SystemUI.createSystemEmbed(
                `🌀 Gate Floor ${run.currentFloor}`,
                `**Floor Type:** ${floorType}\n` +
                `**Risk:** ${run.riskLevel || 0} | **Corruption:** ${run.corruptionLevel || 0}\n` +
                `**Monster:** ${mob.emoji || ''} **${mob.name}**\n` +
                `**Rank:** ${mob.rarity || 'Common'}\n\n` +
                `**Stats:**\n` +
                `❤️ HP: **${mob.maxHp}**\n` +
                `⚔️ ATK: **${mob.attack}**\n` +
                `🛡️ DEF: **${mob.defense}**\n\n` +
                `*Prepare for battle!*`,
                'SYSTEM_BLUE'
            );

            let message;
            if (ctx.isInteraction && run.currentFloor === 1 && !ctx.input.replied) {
                // If this is the very first floor from a fresh command, we might be able to edit the selection message
                message = await ctx.input.editReply({ embeds: [startEmbed], components: [startRow], fetchReply: true });
            } else {
                message = await channel.send({ embeds: [startEmbed], components: [startRow], fetchReply: true });
            }

            // Update run status with message tracking
            run.messageId = message.id;
            run.channelId = channel.id;
            await run.save();

            // Wait for Interaction
            const filter = i => i.user.id === ctx.userId && i.customId.startsWith('gate_fight_');
            const collector = message.createMessageComponentCollector({
                filter,
                time: 60000,
                max: 1
            });

            const startBattle = await new Promise((resolve) => {
                collector.on('collect', async i => {
                    try {
                        await i.deferUpdate();
                        await i.editReply({ components: [] });
                        resolve(true);
                    } catch (e) {
                        console.error('[Gate] Fight Collector Error:', e);
                        resolve(false);
                    }
                });
                collector.on('end', collected => {
                    if (collected.size === 0) resolve(false);
                });
            });

            if (!startBattle) return; // Timed out

            // 4. Setup Battle
            const squadIds = (dbUser.shadowSquad || []).map(id => id.toString());
            const activeSquad = (dbUser.shadows || []).filter(s => squadIds.includes(s._id.toString()));

            // Temporary Arise Shadow (GateRun only)
            if (run.temporaryShadow) {
                const scale = 0.2;
                activeSquad.push({
                    name: run.temporaryShadow.name,
                    level: run.temporaryShadow.level || 1,
                    attack: Math.floor(hunterStats.attack * scale),
                    defense: Math.floor(hunterStats.defense * scale),
                    speed: Math.floor(hunterStats.speed * scale),
                    maxHp: Math.floor(hunterStats.maxHp * scale),
                    str: Math.floor((hunterForStats.str || 10) * scale),
                    vit: Math.floor((hunterForStats.vit || 10) * scale),
                    agi: Math.floor((hunterForStats.agi || 10) * scale),
                    int: Math.floor((hunterForStats.int || 10) * scale),
                    per: Math.floor((hunterForStats.per || 10) * scale)
                });
            }

            const battleState = await battleService.initializeBattle(
                hunterForStats,
                [mob],
                activeSquad,
                itemBonuses,
                { initialHp: run.currentHp }
            );

            let battleOver = false;

            // 5. Animation Loop
            while (!battleOver) {
                battleService.executeTurn(battleState);

                // Update UI every 2 turns or on end
                if (battleState.turn % 2 === 0 || battleState.winner) {
                    const battlePayload = await SystemUI.createBattleUpdateEmbed(battleState.turn, battleState);
                    await message.edit({ ...battlePayload }).catch(() => { });
                    await new Promise(r => setTimeout(r, CONSTANTS.TIMEOUTS.TURN_DELAY));
                }

                if (battleState.winner) battleOver = true;
            }

            // 6. Handle Post-Battle
            return this.handlePostBattle(ctx, run, battleState, mob, message);
        } catch (e) {
            console.error('[Gate] Battle Error:', e);
            if (channel) {
                channel.send(`❌ Battle System Error: ${e.message}`);
            }
        }
    },

    async handlePostBattle(ctx, run, battleState, mob, message) {
        try {
            const { dbUser } = ctx;
            const isWin = battleState.winner === 'hunter';
            const finalHp = battleState.player.currentHp;

            if (isWin) {
                console.log('[Gate] Victory!');
                const rewards = {
                    xp: mob.xpReward,
                    gold: mob.goldReward,
                    essence: 0,
                    items: []
                };

                const isClear = run.currentFloor >= run.maxFloors;
                const updatedRun = await gateService.updateRunProgress(run._id, finalHp, rewards, isClear);

                if (isClear) {
                    const bonusGold = Math.floor(updatedRun.accumulatedRewards.gold * 0.5);
                    const finalGold = updatedRun.accumulatedRewards.gold + bonusGold;
                    const finalXp = Math.floor(updatedRun.accumulatedRewards.xp * 1.5);

                    dbUser.gold += finalGold;
                    dbUser.xp += finalXp;
                    dbUser.dungeonClears = (dbUser.dungeonClears || 0) + 1;
                    await dbUser.save();

                    // Dungeon Break Check (Post-Clear)
                    const DungeonBreakService = require('../services/dungeonBreakService');
                    if (DungeonBreakService.shouldTrigger(updatedRun, false)) {
                        const activeForBreak = {
                            ...battleState.player,
                            attributes: battleState.player.attributes || {}
                        };
                        return DungeonBreakService.start(ctx, { run: updatedRun, activeHunter: activeForBreak });
                    }

                    updatedRun.temporaryShadow = null;
                    updatedRun.ariseAvailable = false;
                    updatedRun.ariseMonster = null;
                    await updatedRun.save();

                    await message.edit({
                        content: `🎉 **GATE CLEARED!**`,
                        embeds: [SystemUI.createSystemEmbed(
                            '🏆 LEGENDARY VICTORY',
                            `**Rank:** ${run.rank} | **Floors:** ${run.maxFloors}\n\n` +
                            `💰 **Rewards:** ${finalGold} Gold (incl. 50% Bonus)\n` +
                            `✨ **XP:** ${finalXp} XP`,
                            'LEGENDARY_ORANGE'
                        )],
                        components: [],
                        files: []
                    });
                } else {
                    await message.edit({
                        content: '',
                        embeds: [SystemUI.createSystemEmbed(
                            `Victory! Floor ${run.currentFloor} Cleared`,
                            `**HP:** ${finalHp}/${run.maxHp}\n` +
                            `**Banked:** +${mob.goldReward} Gold\n` +
                            `*Do you wish to continue?*`,
                            'SUCCESS_GREEN'
                        )],
                        components: [
                            new ActionRowBuilder().addComponents(
                                new ButtonBuilder().setCustomId('gate_continue').setLabel('Continue Deeper').setStyle(ButtonStyle.Danger),
                                new ButtonBuilder().setCustomId('gate_press_on').setLabel('Press On').setStyle(ButtonStyle.Primary),
                                new ButtonBuilder().setCustomId('gate_retreat').setLabel('Retreat & Bank').setStyle(ButtonStyle.Secondary)
                            )
                        ],
                        files: []
                    });

                    const filter = i => i.user.id === ctx.userId;
                    const collector = message.createMessageComponentCollector({ filter, time: 60000, max: 1 });

                    collector.on('collect', async i => {
                        try {
                            await i.deferUpdate();
                            if (i.customId === 'gate_continue') {
                                updatedRun.currentFloor += 1;
                                updatedRun.messageId = null;
                                await updatedRun.save();
                                await i.editReply({ components: [] });
                                return this.handleFloor(ctx, updatedRun);
                            } else if (i.customId === 'gate_press_on') {
                                // Greedy choice: +reward, +risk
                                const bonusGold = Math.floor(mob.goldReward * 0.2);
                                const bonusXp = Math.floor(mob.xpReward * 0.2);

                                updatedRun.riskLevel = (updatedRun.riskLevel || 0) + 1;
                                updatedRun.accumulatedRewards.gold += bonusGold;
                                updatedRun.accumulatedRewards.xp += bonusXp;
                                updatedRun.bankedRewards.gold += bonusGold;
                                updatedRun.bankedRewards.xp += bonusXp;
                                updatedRun.currentFloor += 1;
                                updatedRun.messageId = null;
                                await updatedRun.save();

                                await i.editReply({ components: [] });
                                return this.handleFloor(ctx, updatedRun);
                            } else {
                                // RETREAT
                                dbUser.gold += updatedRun.accumulatedRewards.gold;
                                dbUser.xp += updatedRun.accumulatedRewards.xp;
                                await dbUser.save();
                                updatedRun.status = 'RETREATED';
                                updatedRun.temporaryShadow = null;
                                updatedRun.ariseAvailable = false;
                                updatedRun.ariseMonster = null;
                                await updatedRun.save();

                                await i.editReply({
                                    embeds: [SystemUI.createSystemEmbed('🏃 Retreat', `Banked ${updatedRun.accumulatedRewards.gold} Gold.`, 'SYSTEM_BLUE')],
                                    components: []
                                });
                            }
                        } catch (e) {
                            console.error('Collector Error:', e);
                        }
                    });
                }
            } else {
                console.log('[Gate] Defeat.');
                dbUser.gold += run.accumulatedRewards.gold;
                dbUser.xp += run.accumulatedRewards.xp;
                await dbUser.save();

                run.status = 'FAILED';
                run.temporaryShadow = null;
                run.ariseAvailable = false;
                run.ariseMonster = null;
                await run.save();

                await message.edit({
                    content: '',
                    embeds: [SystemUI.createSystemEmbed(
                        '💀 DEFEATED',
                        `You fell on Floor ${run.currentFloor}.\n\n` +
                        `💰 **Salvaged:** ${run.accumulatedRewards.gold} Gold\n` +
                        `✨ **Salvaged:** ${run.accumulatedRewards.xp} XP\n` +
                        `*The gate expels you...*`,
                        'WARNING_RED'
                    )],
                    components: [],
                    files: []
                });
            }
        } catch (e) {
            console.error('[Gate] handlePostBattle Error:', e);
        }
    }
};

