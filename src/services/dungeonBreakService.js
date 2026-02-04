const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const SystemUI = require('./systemUI');
const BattleService = require('./battleService');
const StatCalculator = require('../utils/statCalculator');
const { COLORS } = require('../utils/constants');

// Configuration
const BASE_BREAK_CHANCE = 0.05; // 5% base chance
const SCALING_FACTOR = 1.2; // Entity is 120% of player stats

const getDungeonBreakOutcome = (rank = 'E') => {
    return {
        isDungeonBreak: Math.random() < BASE_BREAK_CHANCE,
        ariseEligible: true,
        rank
    };
};

const DungeonBreakService = {
    /**
     * Checks if a Dungeon Break triggers after a gate clear
     * @returns {boolean}
     */
    shouldTrigger: (run, isMidGate = false) => {
        const risk = run?.riskLevel || 0;
        const corruption = run?.corruptionLevel || 0;
        const base = isMidGate ? 0.02 : BASE_BREAK_CHANCE;
        const chance = Math.min(0.30, base + (risk * 0.01) + (corruption * 0.02));
        return Math.random() < chance;
    },

    /**
     * Starts the Red Gate Event
     * @param {Object} ctx - Command context
     */
    start: async (ctx, options = {}) => {
        const { dbUser, reply, userId } = ctx;
        const run = options.run || null;
        const activeHunter = options.activeHunter || ctx.activeHunter;

        if (run) {
            run.adrenalineActive = true;
            await run.save();
        }

        // 1. Calculate Player Power for Scaling
        // Calculate dynamic CP based on stats
        const playerCP = (
            (activeHunter.attack || 0) +
            (activeHunter.defense || 0) +
            (activeHunter.speed || 0) +
            (activeHunter.maxHp || 0) +
            (activeHunter.specialPower || 0)
        ) / 2 + (activeHunter.level * 10);

        const hunterAttrs = activeHunter.attributes || {};

        // 2. Generate Entity Stats
        const bossStats = {
            name: 'Red Gate Entity',
            level: activeHunter.level + 2, // Always slightly higher level
            maxHp: Math.floor(activeHunter.maxHp * SCALING_FACTOR * 1.5), // Boss has massive HP
            hp: Math.floor(activeHunter.maxHp * SCALING_FACTOR * 1.5),
            attack: Math.floor(activeHunter.attack * SCALING_FACTOR * 0.9), // 90% of scaled attack to prevent 3-shotting
            defense: Math.floor(activeHunter.defense * SCALING_FACTOR * 0.8), // Slightly lower def so they are hittable
            speed: Math.floor(activeHunter.speed * SCALING_FACTOR),
            rarity: 'SSR', // Always legitimate threats
            isBoss: true,
            useStatsAsIs: true, // Prevent double-scaling in BattleService
            emoji: '',
            origin: 'dungeon_break', // Critical for Arise check
            attributes: { // Data for extraction
                str: Math.floor((activeHunter.str || hunterAttrs.str || 10) * SCALING_FACTOR),
                vit: Math.floor((activeHunter.vit || hunterAttrs.vit || 10) * SCALING_FACTOR),
                agi: Math.floor((activeHunter.agi || hunterAttrs.agi || 10) * SCALING_FACTOR),
                int: Math.floor((activeHunter.int || hunterAttrs.int || 10) * SCALING_FACTOR),
                per: Math.floor((activeHunter.per || hunterAttrs.per || 10) * SCALING_FACTOR)
            }
        };

        // 3. Full Recovery & Buffs (The "Fair Fight" Protocol)
        activeHunter.hp = activeHunter.maxHp;
        activeHunter.mana = 100;

        // Adrenaline Buff (+20%)
        const buffedHunter = {
            ...activeHunter,
            attack: Math.floor(activeHunter.attack * 1.2),
            defense: Math.floor(activeHunter.defense * 1.2),
            speed: Math.floor(activeHunter.speed * 1.2),
            name: `${activeHunter.name} (Adrenaline)`
        };

        // 4. Intro Embed
        const introEmbed = new EmbedBuilder()
            .setTitle('DUNGEON BREAK DETECTED')
            .setColor('#FF0000')
            .setDescription(
                `The gate isn't closing... The mana density is spiking off the charts!\n\n` +
                `**You have been pulled into a Red Gate.**\n\n` +
                `**Entity**: ${bossStats.name}\n` +
                `**Mana Wave**: Your HP & Mana have been fully restored!\n` +
                `**Survival Instinct**: All stats increased by **20%**!`
            )
            .setFooter({ text: 'There is no escape. Win or Die.' });

        const startButton = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('start_red_fight')
                .setLabel('FIGHT FOR YOUR LIFE')
                .setStyle(ButtonStyle.Danger)
        );

        const response = await reply({ embeds: [introEmbed], components: [startButton] });

        const collector = response.createMessageComponentCollector({
            filter: i => i.user.id === userId && i.customId === 'start_red_fight',
            time: 60000,
            max: 1
        });

        const fs = require('fs');
        const path = require('path');

        const logDebug = (msg) => {
            try {
                fs.appendFileSync(path.join(__dirname, '../debug_trace.txt'), `[${new Date().toISOString()}] [DBService] ${msg}\n`);
            } catch (e) { /* ignore */ }
        };

        collector.on('collect', async i => {
            try {
                await i.deferUpdate();
                // Start the battle immediately
                logDebug(`Starting Red Gate Battle with Boss: ${bossStats.name}`);
                const battleState = await BattleService.startBattle(ctx, buffedHunter, bossStats, true);

                if (run && battleState && battleState.winner === 'hunter') {
                    run.ariseAvailable = true;
                    run.ariseMonster = {
                        monsterId: Date.now(),
                        name: bossStats.name,
                        rarity: bossStats.rarity,
                        level: bossStats.level,
                        origin: 'dungeon_break',
                        attributes: bossStats.attributes,
                        timestamp: new Date()
                    };
                    await run.save();
                }
            } catch (error) {
                logDebug(`CRITICAL ERROR starting battle: ${error.stack || error.message}`);
                try {
                    await i.followUp({ content: `❌ Error starting battle: ${error.message}`, ephemeral: true });
                } catch (e) { console.error(e); }
            }
        });
    }
};

module.exports = DungeonBreakService;
module.exports.getDungeonBreakOutcome = getDungeonBreakOutcome;


