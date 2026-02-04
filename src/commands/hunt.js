const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, MessageFlags, AttachmentBuilder } = require('discord.js');
const Monster = require('../models/Monster');
const { initializeBattle, executeTurn } = require('../services/battleService');
const { calculateBattleRewards, rollItemDrop } = require('../services/rewardService');
const SystemUI = require('../services/systemUI');
const { checkHunterLevelUp, checkPlayerLevelUp, updateStamina } = require('../services/userService');
const { getItemAttributeBonuses } = require('../services/itemService');
const Hunter = require('../models/Hunter');
const statCalculator = require('../utils/statCalculator');
const imageService = require('../services/imageService');
const CONSTANTS = require('../utils/constants');

/**
 * Get random monster scaled to hunter's power
 * @param {Object} hunterInstance - Hunter instance data
 * @param {Object} hunterStats - Current combat stats
 * @returns {Promise<Object>} - Scaled monster object
 */
const getRandomMonster = async (hunterInstance, hunterStats) => {
    const hunterLevel = hunterInstance.level;
    const monsters = await Monster.find({
        minPlayerLevel: { $lte: hunterLevel }
    });

    const available = monsters.filter(m => !m.maxPlayerLevel || hunterLevel <= m.maxPlayerLevel);
    const selected = available.length > 0
        ? available[Math.floor(Math.random() * available.length)]
        : await Monster.findOne();

    // DYNAMIC SCALING (v1.5)
    // Scale mob to ~80% of Hunter Power (with variance)
    const variance = (Math.random() * 0.2) + 0.7; // 0.7 to 0.9
    const scaledStats = statCalculator.calculateRelativeStats(selected, hunterStats, variance);

    return {
        mobId: selected.mobId,
        name: selected.name,
        type: selected.type,
        maxHp: scaledStats.maxHp,
        attack: scaledStats.attack,
        defense: scaledStats.defense,
        speed: scaledStats.speed,
        specialPower: scaledStats.specialPower,
        specialAbility: selected.specialAbility,
        emoji: selected.emoji,
        imageUrl: selected.imageUrl,
        level: hunterLevel,
        rarity: selected.rarity,
        useStatsAsIs: true // Tell battleService to trust these values
    };
};

/**
 * 1. Prepare hunt - Validate requirements and setup
 * @param {Object} ctx - Command context
 * @param {Object} dbUser - Database user object
 * @returns {Object} - { valid, hunter, staminaData, monster, error }
 */
const prepareHunt = async (ctx, dbUser) => {
    const { reply } = ctx;

    // Validate active hunter
    const activeHunter = dbUser.hunters.find(h => h.instanceId === dbUser.activeHunterId) || dbUser.hunters[0];
    if (!activeHunter) {
        await reply({
            embeds: [SystemUI.createSystemEmbed(
                'System Alert',
                'No active hunter found. Use `/inv` and `/select` to assign a leader.',
                'WARNING_RED'
            )],
            ephemeral: true
        });
        return { valid: false, error: 'NO_HUNTER' };
    }

    // Check stamina
    const staminaData = updateStamina(dbUser);
    const huntCost = CONSTANTS.STAMINA_COSTS.HUNT;

    if (staminaData.current < huntCost) {
        const nextIn = Math.ceil(staminaData.nextTickMs / 60000);
        await reply({
            embeds: [SystemUI.createSystemEmbed(
                'Low Energy',
                `You don't have enough stamina to hunt.\nCost: **${huntCost}** | Available: **${staminaData.current}**\n\n+1 Stamina in **${nextIn}m**.`,
                'WARNING_RED'
            )],
            ephemeral: true
        });
        return { valid: false, error: 'LOW_STAMINA' };
    }

    // Load Full Hunter Data for Stat Calc
    const hunterData = await Hunter.findOne({ hunterId: activeHunter.hunterId });
    if (!hunterData) return { valid: false, error: 'HUNTER_DATA_MISSING' };

    const hunterForStats = { ...hunterData.toObject(), ...activeHunter };
    const itemBonuses = getItemAttributeBonuses(dbUser, activeHunter.instanceId);

    const hunterStats = statCalculator.calculateCombatStats(hunterForStats, {
        rarity: hunterForStats.rarity,
        ascension: hunterForStats.ascension || 0,
        itemBonuses,
        entityType: 'HUNTER',
        playerStats: dbUser.stats
    });

    // Load monster scaled to these stats
    const monster = await getRandomMonster(activeHunter, hunterStats);
    console.log(`[Hunt] Scaled Monster: ${monster.name} (HP: ${monster.maxHp}, ATK: ${monster.attack})`);

    return {
        valid: true,
        hunter: activeHunter,
        staminaData,
        monster,
        huntCost
    };
};

/**
 * 2. Execute battle - Run battle simulation with animation
 * @param {Object} hunter - Active hunter
 * @param {Object} monster - Target monster
 * @param {Array} shadowSquad - Active shadow squad
 * @param {Object} itemBonuses - Equipment bonuses
 * @param {Object} response - Discord message to update
 * @param {Buffer} battleImageBuffer - Battle image
 * @returns {Promise<Object>} - { battleState, isWin }
 */
const executeBattle = async (hunter, monster, shadowSquad, itemBonuses, response, battleImageBuffer) => {
    console.log('[Hunt] Initializing battle...');

    // Initialize battle state
    const battleState = await initializeBattle(hunter, [monster], shadowSquad, itemBonuses);
    let battleOver = false;

    // Define a stable filename for this battle session
    const battleImageFileName = `battle_${Date.now()}.png`;

    console.log('[Hunt] Starting combat loop...');

    // Initial start message (optional, usually quickly overwritten)
    // Initial start message
    await response.edit({
        content: '**BATTLE START**',
        embeds: [SystemUI.createSystemEmbed('Battle Commencing', 'Initializing combat systems...', 'SYSTEM_BLUE')],
        components: [],
        files: []
    }).catch(() => { });

    // Battle animation loop
    let isFirstTurn = true;
    while (!battleOver) {
        const result = executeTurn(battleState);
        battleOver = result;

        // Get latest turn log
        const latestTurn = battleState.turnLog[battleState.turnLog.length - 1];

        // Create and display battle update
        // We only upload the file on the first turn
        const battlePayload = await SystemUI.createBattleUpdateEmbed(
            latestTurn.turn,
            battleState,
            {
                imageBuffer: battleImageBuffer,
                fileName: battleImageFileName,
                includeFile: isFirstTurn
            }
        );

        const editPayload = {
            content: '',
            embeds: battlePayload.embeds,
            components: []
        };

        // ONLY include files if we actually have them (First Turn).
        // If we pass an empty array to .edit(), it DELETES existing attachments.
        // We want to KEEP the attachment from the first turn.
        if (battlePayload.files && battlePayload.files.length > 0) {
            editPayload.files = battlePayload.files;
            isFirstTurn = false; // Next turns won't re-upload
        }

        await response.edit(editPayload).catch((err) => {
            console.error('[Hunt] Battle loop error:', err.message);
        });

        await new Promise(r => setTimeout(r, CONSTANTS.TIMEOUTS.TURN_DELAY));
    }

    console.log(`[Hunt] Battle complete. Winner: ${battleState.winner}`);

    return {
        battleState,
        isWin: battleState.winner === 'hunter'
    };
};

/**
 * 3. Process battle results - Handle XP, level-ups, and database updates
 * @param {Object} dbUser - Database user object
 * @param {Object} hunter - Active hunter
 * @param {Object} battleResults - Battle outcome
 * @param {Object} rewards - Calculated rewards
 * @returns {Promise<Object>} - { hunterLevelUp, playerLevelUp }
 */
const processBattleResults = async (dbUser, hunter, battleResults, rewards) => {
    const { isWin } = battleResults;

    // Find hunter in database (get fresh reference)
    const dbHunter = dbUser.hunters.id(hunter._id) || dbUser.hunters.find(h => h.hunterId === hunter.hunterId);

    if (!dbHunter) {
        console.warn(`[Hunt] Could not find hunter ${hunter.hunterId} in dbUser.hunters!`);
        return { hunterLevelUp: { levelUpCount: 0 }, playerLevelUp: { levelUpCount: 0 } };
    }

    // Apply hunter rewards
    dbHunter.xp += rewards.xp;
    dbHunter.totalHunts = (dbHunter.totalHunts || 0) + 1;
    if (isWin) {
        dbHunter.wins = (dbHunter.wins || 0) + 1;
    } else {
        dbHunter.losses = (dbHunter.losses || 0) + 1;
    }

    // Check hunter level-up
    const hunterLevelUp = checkHunterLevelUp(dbHunter, dbUser.level);
    if (hunterLevelUp.levelUpCount > 0) {
        console.log(`[Hunt] Hunter ${dbHunter.name} leveled up ${hunterLevelUp.levelUpCount} time(s)!`);
    }

    // Check player level-up
    const playerLevelUp = checkPlayerLevelUp(dbUser, rewards.xp);
    if (playerLevelUp.levelUpCount > 0) {
        console.log(`[Hunt] Player leveled up ${playerLevelUp.levelUpCount} time(s)! Now level ${dbUser.level}`);
    }

    // Save to database
    console.log('[Hunt] Saving user data...');
    await dbUser.save();
    console.log('[Hunt] User data saved successfully.');

    return { hunterLevelUp, playerLevelUp };
};

/**
 * 4. Handle battle rewards - Calculate and apply all rewards
 * @param {Object} dbUser - Database user object
 * @param {Object} monster - Defeated monster
 * @param {boolean} isWin - Whether player won
 * @returns {Promise<Object>} - { rewards, keyDropped }
 */
const handleBattleRewards = async (dbUser, monster, isWin) => {
    // Calculate base rewards
    const rewards = calculateBattleRewards(1, monster.level || 1, isWin, 0, 0);
    dbUser.gold += rewards.gold;
    dbUser.dailyHuntsUsed = (dbUser.dailyHuntsUsed || 0) + 1;

    let keyDropped = false;

    if (isWin) {
        // Update win counter
        dbUser.totalWins = (dbUser.totalWins || 0) + 1;

        // Drop Gate Key (40% chance)
        const keyRoll = Math.random();
        if (keyRoll < CONSTANTS.KEY_DROP_CHANCE) {
            dbUser.gateKeys = (dbUser.gateKeys || 0) + 1;
            keyDropped = true;
        }

        // Drop Essence Stones (30% chance, 5-15 stones)
        if (Math.random() < 0.30) {
            const essenceDrop = Math.floor(Math.random() * 11) + 5; // 5-15
            dbUser.essenceStones = (dbUser.essenceStones || 0) + essenceDrop;
            rewards.essenceStones = essenceDrop;
        }

        // Roll for Item Drop
        const droppedItem = rollItemDrop('hunt');
        if (droppedItem) {
            dbUser.inventory.push(droppedItem);
            rewards.item = droppedItem;
            console.log(`[Hunt] Item Dropped: ${droppedItem.name} (${droppedItem.rarity})`);
        }

        // Save defeated monster for Arise system
        if (monster.level >= 10 || ['Rare', 'SR', 'SSR', 'Special'].includes(monster.rarity)) {
            dbUser.lastDefeatedMonster = {
                monsterId: monster.mobId,
                name: monster.name,
                rarity: monster.rarity || 'Common',
                level: monster.level,
                attributes: {
                    str: monster.str || 10,
                    vit: monster.vit || 10,
                    agi: monster.agi || 10,
                    int: monster.int || 10,
                    per: monster.per || 10
                },
                timestamp: new Date()
            };
        }
    } else {
        // Update loss counter
        dbUser.totalLosses = (dbUser.totalLosses || 0) + 1;
    }

    // Update daily quest progress
    if (dbUser.dailyQuest && !dbUser.dailyQuest.claimed) {
        const now = new Date();
        const questValid = dbUser.dailyQuest.issuedAt && now <= new Date(dbUser.dailyQuest.expiresAt);

        if (questValid) {
            // Hunt Task
            const huntTask = dbUser.dailyQuest.tasks.find(t => t.id === 'hunts');
            if (huntTask && !huntTask.completed) {
                huntTask.progress = Math.min(huntTask.progress + 1, huntTask.target);
                if (huntTask.progress >= huntTask.target) huntTask.completed = true;
            }

            // Win Task
            if (isWin) {
                const winTask = dbUser.dailyQuest.tasks.find(t => t.id === 'wins');
                if (winTask && !winTask.completed) {
                    winTask.progress = Math.min(winTask.progress + 1, winTask.target);
                    if (winTask.progress >= winTask.target) winTask.completed = true;
                }
            }
        }
    }

    return { rewards, keyDropped };
};

/**
 * Main command execute function
 */
module.exports = {
    name: 'hunt',
    description: 'Start a hunt against a random monster',
    slashData: new SlashCommandBuilder()
        .setName('hunt')
        .setDescription('Start a hunt against a random monster'),

    async execute(ctx) {
        const { userId, dbUser, reply, input, isInteraction } = ctx;

        // 1. Prepare hunt (validate and setup)
        const preparation = await prepareHunt(ctx, dbUser);
        if (!preparation.valid) return;

        const { hunter, staminaData, monster, huntCost, hunterStats } = preparation;

        // Generate battle image
        let battleImageBuffer = await imageService.generateBattleImage(hunter.imageUrl, monster.imageUrl);

        // Send preparation UI
                const sendPrep = async () => {
            const fileName = `battle_preview_${Date.now()}.png`;

            const embed = SystemUI.createSystemEmbed(
                'DUNGEON DETECTED',
                SystemUI.createHeader(`Mob Analysis: ${monster.name} (Lv.${monster.level})`) +
                `\n**Hunter**: ${hunter.name} (Lv.${hunter.level})` +
                `\n**Target**: ${monster.emoji} ${monster.name}` +
                `\n\n**Mission**: Eliminate the target to obtain rewards.` +
                `\n**Energy Cost**: ${huntCost} (Available: ${staminaData.current})`,
                'SYSTEM_BLUE'
            );

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('start').setLabel('START').setStyle(ButtonStyle.Success),
                new ButtonBuilder().setCustomId('flee').setLabel('FLEE').setStyle(ButtonStyle.Secondary),
                new ButtonBuilder().setCustomId('reroll').setLabel(`REROLL(${CONSTANTS.COOLDOWNS.REROLL_COST}g)`).setStyle(ButtonStyle.Primary)
            );

            const payload = { embeds: [embed], components: [row] };

            if (battleImageBuffer) {
                embed.setImage(`attachment://${fileName}`);
                payload.files = [new AttachmentBuilder(battleImageBuffer, { name: fileName })];
            }

            if (isInteraction) {
                return await input.editReply(payload);
            }
            return await reply(payload);
        };

        const response = await sendPrep();
        const collector = response.createMessageComponentCollector({
            componentType: ComponentType.Button,
            time: CONSTANTS.TIMEOUTS.BATTLE_PREP
        });

        // Handle button interactions
        collector.on('collect', async i => {
            if (i.user.id !== userId) {
                return i.reply({ content: 'Hostile takeover? Start your own hunt!', flags: [MessageFlags.Ephemeral] });
            }

            // FLEE button
            if (i.customId === 'flee') {
                await i.update({ content: 'You fled the battle safely.', embeds: [], components: [], files: [] });
                return collector.stop();
            }

            // REROLL button
            if (i.customId === 'reroll') {
                if (dbUser.gold < CONSTANTS.COOLDOWNS.REROLL_COST) {
                    return i.reply({ content: 'Not enough gold to reroll.', flags: [MessageFlags.Ephemeral] });
                }

                dbUser.gold -= CONSTANTS.COOLDOWNS.REROLL_COST;
                const newMonster = await getRandomMonster(hunter, hunterStats);
                Object.assign(monster, newMonster); // Update monster reference

                // Regenerate image
                battleImageBuffer = await imageService.generateBattleImage(hunter.imageUrl, monster.imageUrl);
                const fileName = `battle_reroll_${Date.now()}.png`;

                const regenInfo = staminaData.nextTickMs > 0 ? ` \`(+1 in ${Math.ceil(staminaData.nextTickMs / 60000)}m)\`` : '';
                const rerollEmbed = SystemUI.createSystemEmbed(
                    'DUNGEON DETECTED (REROLLED)',
                    SystemUI.createHeader(`Mob Analysis: ${monster.name} (Lv.${monster.level})`) +
                    `\n**Hunter**: ${hunter.name} (Lv.${hunter.level})` +
                    `\n**Target**: ${monster.emoji} ${monster.name}` +
                    `\n\n**Mission**: Eliminate the target to obtain rewards.` +
                    `\n**Energy Cost**: ${huntCost} (Available: ${staminaData.current})${regenInfo}`,
                    'SYSTEM_BLUE'
                );

                const updatePayload = { embeds: [rerollEmbed] };
                if (battleImageBuffer) {
                    rerollEmbed.setImage(`attachment://${fileName}`);
                    updatePayload.files = [new AttachmentBuilder(battleImageBuffer, { name: fileName })];
                }

                await i.update(updatePayload);
                return;
            }

            // START button
            if (i.customId === 'start') {
                try {
                    // Consume stamina
                    dbUser.stamina -= huntCost;
                    dbUser.lastStaminaUpdate = new Date();
                    await dbUser.save();

                    console.log(`[Hunt] Battle starting for user ${userId}. Stamina used. Remaining: ${dbUser.stamina}`);
                    collector.stop();

                    // Remove buttons
                    await i.update({ components: [] }).catch(err => console.error('[Hunt] Failed to update interaction:', err));

                    // Prepare battle data
                    const squadIds = (dbUser.shadowSquad || []).map(id => id.toString());
                    const activeSquad = (dbUser.shadows || []).filter(s => squadIds.includes(s._id.toString()));
                    const itemBonuses = getItemAttributeBonuses(dbUser, hunter.instanceId);

                    // 2. Execute battle
                    const battleResults = await executeBattle(hunter, monster, activeSquad, itemBonuses, response, battleImageBuffer);

                    // 4. Handle battle rewards
                    const { rewards, keyDropped } = await handleBattleRewards(dbUser, monster, battleResults.isWin);

                    // 3. Process battle results (XP, level-ups, save)
                    const { hunterLevelUp, playerLevelUp } = await processBattleResults(dbUser, hunter, battleResults, rewards);

                    // Display results
                    const hunterObj = hunter.toObject ? hunter.toObject() : hunter;
                    const resultEmbed = SystemUI.createResultEmbed(
                        battleResults.battleState.winner,
                        rewards,
                        { ...hunterObj, hp: battleResults.battleState.player.currentHp, maxHp: battleResults.battleState.player.maxHp },
                        monster
                    );

                    // Add key drop notification
                    if (keyDropped) {
                        resultEmbed.addFields({
                            name: 'KEY FOUND',
                            value: `You found a **Gate Key**.\nTotal Keys: ${dbUser.gateKeys}`,
                            inline: false
                        });
                    }

                    // Add level-up notification
                    if (playerLevelUp.levelUpCount > 0) {
                        resultEmbed.addFields({
                            name: 'LEVEL UP',
                            value: `You leveled up **${playerLevelUp.levelUpCount}** time(s).\nYou are now **Level ${dbUser.level}**.\nGained **${playerLevelUp.levelUpCount * 5}** AP.`,
                            inline: false
                        });
                    } else if (playerLevelUp.capped) {
                        resultEmbed.addFields({
                            name: 'MAX LEVEL REACHED',
                            value: `Gained **${rewards.xp}** XP (Banked for v1.3).\nTotal Banked: **${dbUser.bankedXp.toLocaleString()}**`,
                            inline: false
                        });
                    }

                    // Update message with results
                    await response.edit({ embeds: [resultEmbed], files: [] }).catch(err => {
                        if (err.code !== 10008) console.error('[Hunt] Failed to edit result message:', err.message);
                    });

                } catch (error) {
                    console.error('[Hunt] Command Error:', error);
                    console.error('[Hunt] Error Stack:', error.stack);

                    try {
                        const errorEmbed = SystemUI.createSystemEmbed(
                            'System Error',
                            'An error occurred while processing your hunt rewards.',
                            'WARNING_RED'
                        );

                        if (i.replied || i.deferred) {
                            await i.followUp({ embeds: [errorEmbed], flags: [MessageFlags.Ephemeral] });
                        } else {
                            await i.reply({ embeds: [errorEmbed], flags: [MessageFlags.Ephemeral] });
                        }
                    } catch (e) {
                        console.error('[Hunt] Failed to send error message:', e);
                    }
                }
            }
        });

        // Handle timeout
        collector.on('end', (collected, reason) => {
            if (reason === 'time') {
                response.edit({
                    content: 'Hunt preparation timed out.',
                    components: [],
                    embeds: [],
                    files: []
                }).catch(() => { });
            }
        });
    }
};







