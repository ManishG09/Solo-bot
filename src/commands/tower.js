const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { initializeBattle, executeTurn } = require('../services/battleService');
const SystemUI = require('../services/systemUI');
const User = require('../models/User');
const Monster = require('../models/Monster');
const { checkPlayerLevelUp } = require('../services/userService');
const CONSTANTS = require('../utils/constants');

module.exports = {
    name: 'tower',
    description: 'Challenge the Demon\'s Tower',
    slashData: new SlashCommandBuilder()
        .setName('tower')
        .setDescription('Challenge the Demon\'s Tower to prove your strength.'),

    async execute(ctx) {
        const { reply, dbUser, userId } = ctx;

        // 1. Check Unlock
        if (dbUser.level < 10) {
            return reply({
                embeds: [SystemUI.createSystemEmbed(
                    'TOWER LOCKED',
                    'You must reach **Level 10** to enter the Tower.',
                    'WARNING_RED'
                )],
                ephemeral: true
            });
        }

        // Initialize floor if first time
        if (!dbUser.towerFloor || dbUser.towerFloor < 1) dbUser.towerFloor = 1;
        const currentFloor = dbUser.towerFloor;

        // 2. Setup Hunter & Reference Stats
        const hunterInstance = dbUser.hunters.find(h => h.instanceId === dbUser.activeHunterId) || dbUser.hunters[0];
        if (!hunterInstance) {
            return reply({ content: 'You need an active hunter!', ephemeral: true });
        }

        const Hunter = require('../models/Hunter');
        const activeHunterTemplate = await Hunter.findOne({ hunterId: hunterInstance.hunterId });
        if (!activeHunterTemplate) {
            return reply({ content: 'Hunter template not found.', ephemeral: true });
        }

        // Merge instance stats onto template for combat
        const hunterForStats = { ...activeHunterTemplate.toObject(), ...hunterInstance.toObject ? hunterInstance.toObject() : hunterInstance };

        // Calculate Hunter Combat Stats for scaling reference
        const statCalculator = require('../utils/statCalculator');
        const hunterStats = statCalculator.calculateCombatStats(hunterForStats, {
            rarity: hunterForStats.rarity,
            ascension: hunterForStats.ascension || 0,
            entityType: 'HUNTER',
            playerStats: dbUser.stats
        });

        // Shadows exist in data but MUST NOT be applied in Tower mode
        const activeSquad = [];

        // 3. Generate Dynamic Floor Guardian
        // Balance: Floor 1 is 65% power, increases by 2% per floor.
        const floorDifficulty = 0.65 + (currentFloor - 1) * 0.02;
        let tierMod = 0.0;
        let guardianTier = 'Tower Shade';
        let guardianName = 'Tower Shade';

        const abilityPools = {
            shade: [
                { name: 'Crushing Blow', type: 'single_damage', value: 120, target: 'single_enemy' },
                { name: 'Sapping Mist', type: 'debuff', value: 8, duration: 2, effect: { enemyDefensePercent: -8 } }
            ],
            keeper: [
                { name: 'Iron Guard', type: 'self_buff', value: 12, duration: 2 },
                { name: 'Sealing Strike', type: 'debuff', value: 10, duration: 2, effect: { enemyDefensePercent: -10 } }
            ],
            overlord: [
                { name: 'Overlord Surge', type: 'self_buff', value: 18, duration: 3 },
                { name: 'Ruin Brand', type: 'dot', duration: 3 }
            ]
        };

        if (currentFloor % 10 === 0) {
            guardianTier = 'Tower Overlord';
            guardianName = 'Tower Overlord';
            tierMod = 0.30;
        } else if (currentFloor % 5 === 0) {
            guardianTier = 'Tower Keeper';
            guardianName = 'Tower Keeper';
            tierMod = 0.15;
        }

        const finalDifficulty = floorDifficulty * (1 + tierMod);
        const scaledStats = statCalculator.calculateRelativeStats({ hpMod: 1.2, atkMod: 1.0, defMod: 1.0 }, hunterStats, finalDifficulty);

        const poolKey = (guardianTier === 'Tower Overlord') ? 'overlord' : (guardianTier === 'Tower Keeper' ? 'keeper' : 'shade');
        const pool = abilityPools[poolKey];
        const abilityIndex = currentFloor % pool.length;
        const guardianAbility = pool[abilityIndex];

        let difficultyLabel = 'Low';
        if (finalDifficulty >= 1.10) difficultyLabel = 'High';
        else if (finalDifficulty >= 0.85) difficultyLabel = 'Medium';

        const guardian = {
            id: `tower_f${currentFloor}`,
            name: guardianName,
            type: 'mob',
            rarity: 'SR',
            level: currentFloor + 10,

            // Scaled Stats (Dynamic)
            maxHp: scaledStats.maxHp,
            currentHp: scaledStats.maxHp,
            attack: scaledStats.attack,
            defense: scaledStats.defense,
            speed: scaledStats.speed,
            specialPower: scaledStats.specialPower,
            useStatsAsIs: true,

            specialAbility: guardianAbility
        };

        // Start Battle Interaction Flow
        const startRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`tower_fight_${currentFloor}`)
                .setLabel('Start Fight')
                .setStyle(ButtonStyle.Danger)
        );

        const embed = SystemUI.createSystemEmbed(
            `TOWER FLOOR ${currentFloor}`,
            `**Guardian Tier:** ${guardianTier}\n` +
            `**Guardian:** ${guardian.name}\n` +
            `**Difficulty:** ${difficultyLabel}\n` +
            `**Ability:** ${guardianAbility.name}\n\n` +
            `**Stats:**\n` +
            `HP: **${guardian.maxHp}**\n` +
            `ATK: **${guardian.attack}**\n` +
            `DEF: **${guardian.defense}**\n\n` +
            `*Review the guardian and start when ready.*`,
            'SYSTEM_BLUE'
        );

        const response = await reply({ embeds: [embed], components: [startRow], fetchReply: true });

        // Wait for Interaction
        const filter = i => i.user.id === userId && i.customId.startsWith('tower_fight_');
        const collector = response.createMessageComponentCollector({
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
                    console.error('[Tower] Fight Collector Error:', e);
                    resolve(false);
                }
            });
            collector.on('end', collected => {
                if (collected.size === 0) resolve(false);
            });
        });

        if (!startBattle) {
            return; // Interaction timed out or error
        }

        // --- Battle Loop ---
        console.log(`[Tower] Starting Floor ${currentFloor} battle.`);
        const battleState = await initializeBattle(hunterForStats, [guardian], activeSquad);

        // Apply tower-only temporary bonus (from previous milestone)
        const towerBonus = dbUser.towerTempBonus;
        const applyTowerBonus = towerBonus && towerBonus.expiresFloor >= currentFloor;
        if (applyTowerBonus) {
            battleState.player.attack += (towerBonus.attack || 0);
            battleState.player.defense += (towerBonus.defense || 0);
            battleState.player.maxHp += (towerBonus.hp || 0);
            battleState.player.currentHp += (towerBonus.hp || 0);
            battleState.player.baseAtkConstant += (towerBonus.attack || 0);
        }

        let battleOver = false;

        // Animation Loop
        while (!battleOver) {
            executeTurn(battleState);

            // Update UI every 2 turns or on end
            if (battleState.turn % 2 === 0 || battleState.winner) {
                const battlePayload = await SystemUI.createBattleUpdateEmbed(battleState.turn, battleState);
                await response.edit({ ...battlePayload }).catch(() => { });
                await new Promise(r => setTimeout(r, CONSTANTS.TIMEOUTS.TURN_DELAY));
            }

            if (battleState.winner) battleOver = true;
        }

        // 4. Handle Result
        const isWin = battleState.winner === 'hunter';

        if (isWin) {
            // Rewards
            const xpReward = 100 * currentFloor;
            const goldReward = 50 * currentFloor;
            const stoneReward = (currentFloor % 10 === 0) ? 10 : (currentFloor % 5 === 0 ? 5 : 0);
            let towerBonusNote = '';
            if (currentFloor % 10 === 0) {
                dbUser.towerTempBonus = {
                    attack: 10,
                    defense: 10,
                    hp: 50,
                    expiresFloor: currentFloor + 1
                };
                towerBonusNote = '\nTower Bonus: +10 ATK, +10 DEF, +50 HP (next floor only)';
            }

            // Handle XP and Level up
            const levelUp = checkPlayerLevelUp(dbUser, xpReward);
            dbUser.gold += goldReward;
            if (stoneReward > 0) dbUser.essenceStones = (dbUser.essenceStones || 0) + stoneReward;

            // Advance Floor
            dbUser.towerFloor++;

            // Clear consumed tower bonus
            if (applyTowerBonus) dbUser.towerTempBonus = null;

            await dbUser.save();

            const winEmbed = new EmbedBuilder()
                .setColor('#00FF00')
                .setTitle(`FLOOR ${currentFloor} CLEARED`)
                .setDescription(`The guardian falls.\n\n**Rewards:**\nXP: +${xpReward}\nGold: +${goldReward}\n${stoneReward > 0 ? `Essence Stones: +${stoneReward}\n` : ''}${towerBonusNote}`)
                .setFooter({ text: `Next: Floor ${currentFloor + 1}` });

            if (levelUp.levelUpCount > 0) {
                const totalAP = levelUp.levelUpCount * 5;
                winEmbed.addFields({ name: 'LEVEL UP', value: `You reached **Level ${dbUser.level}**!\nGained **${totalAP}** Attribute Points!` });
            }

            await response.edit({ embeds: [winEmbed] });

        } else {
            if (applyTowerBonus) {
                dbUser.towerTempBonus = null;
                await dbUser.save();
            }

            const loseEmbed = new EmbedBuilder()
                .setColor('#FF0000')
                .setTitle(`DEFEATED ON FLOOR ${currentFloor}`)
                .setDescription(`The tower rejects you.\n\nHint: Watch for **${guardianAbility.name}**.\n\n*Get stronger and return.*`)
                .setFooter({ text: 'No progress lost. Try again.' });

            await response.edit({ embeds: [loseEmbed] });
        }
    }
};
