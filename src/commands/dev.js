/**
 * /dev Command
 * Admin-only command for testing and giveaways
 */

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const User = require('../models/User');
const SystemUI = require('../services/systemUI');
const DungeonBreakService = require('../services/dungeonBreakService');
const Hunter = require('../models/Hunter');
const fs = require('fs');
const path = require('path');

// Read dev ID from environment variable
const DEV_IDS = [
    process.env.BOT_OWNER_ID
].filter(Boolean);

const logDebug = (msg) => {
    try {
        fs.appendFileSync(path.join(__dirname, '../debug_trace.txt'), `[${new Date().toISOString()}] ${msg}\n`);
    } catch (e) { /* ignore */ }
};

module.exports = {
    name: 'dev',
    description: 'Developer commands for testing',
    slashData: new SlashCommandBuilder()
        .setName('dev')
        .setDescription('Developer commands for testing')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(sub =>
            sub.setName('give')
                .setDescription('Give resources to a user')
                .addUserOption(opt => opt.setName('user').setDescription('Target user').setRequired(true))
                .addStringOption(opt =>
                    opt.setName('resource')
                        .setDescription('Resource type')
                        .setRequired(true)
                        .addChoices(
                            { name: '💎 Essence Stones', value: 'essence' },
                            { name: '💰 Gold', value: 'gold' },
                            { name: '🔑 Gate Keys', value: 'keys' },
                            { name: '✨ XP', value: 'xp' }
                        ))
                .addIntegerOption(opt => opt.setName('amount').setDescription('Amount to give').setRequired(true)))
        .addSubcommand(sub =>
            sub.setName('reset')
                .setDescription('Reset a user\'s pity counter')
                .addUserOption(opt => opt.setName('user').setDescription('Target user').setRequired(true)))
        .addSubcommand(sub =>
            sub.setName('stats')
                .setDescription('View server statistics'))
        .addSubcommand(sub =>
            sub.setName('break')
                .setDescription('🚨 Force Trigger a Dungeon Break (Red Gate)')),

    async execute(ctx) {
        const { input, reply, userId, isInteraction } = ctx;

        // Check if user is a dev
        if (!DEV_IDS.includes(userId)) {
            return reply({
                content: '❌ This command is restricted to developers.',
                ephemeral: true
            });
        }

        if (!isInteraction) {
            return reply({ content: '❌ This command only works as a slash command.', ephemeral: true });
        }

        const subcommand = input.options.getSubcommand();

        try {
            if (subcommand === 'break') {
                // Manually load user context since dev commands don't auto-fetch in index.js for all subcommands
                const dbUser = await User.findOne({ userId: userId });
                if (!dbUser) return reply({ content: '❌ Error: You are not registered.', ephemeral: true });

                // Load Active Hunter
                let activeHunter = null;
                const hunterInstance = dbUser.hunters.find(h => h.instanceId === dbUser.activeHunterId);

                if (hunterInstance) {
                    // Fetch the Base Template
                    const hunterTemplate = await Hunter.findOne({ hunterId: hunterInstance.hunterId });
                    if (hunterTemplate) {
                        // Merge: Template Base + Instance Progression
                        activeHunter = {
                            ...hunterTemplate.toObject(),
                            ...hunterInstance.toObject ? hunterInstance.toObject() : hunterInstance
                        };
                    } else {
                        // Fallback if template missing (shouldn't happen)
                        activeHunter = hunterInstance;
                    }
                }

                if (activeHunter) {
                    logDebug(`Resolving stats for ${activeHunter.name} (Lv ${activeHunter.level})`);

                    // --- FIX: Calculate Stats ---
                    const { getItemAttributeBonuses } = require('../services/itemService');
                    const statCalculator = require('../utils/statCalculator');

                    const itemBonuses = getItemAttributeBonuses(dbUser, hunterInstance.instanceId);

                    // SAFEGUARD: If stats are suspiciously low (Base 10) for a high level hunter, applying growth
                    // This happens if the DB only stores level but not the incremented attributes
                    if (activeHunter.level > 1 && (activeHunter.str <= 15 || !activeHunter.str)) {
                        logDebug(`Detected low stats/missing growth. Applying class growth for Lv ${activeHunter.level}`);
                        statCalculator.applyClassGrowth(activeHunter, activeHunter.jobClass, activeHunter.level - 1);
                    }

                    // Calculate final combat stats (Attack, Def, HP, etc.)
                    const calculatedMock = statCalculator.calculateCombatStats(activeHunter, {
                        rarity: activeHunter.rarity,
                        ascension: activeHunter.ascension || 0,
                        itemBonuses: itemBonuses,
                        entityType: 'HUNTER',
                        playerStats: dbUser.stats // In case user has global passives
                    });

                    // Merge calculated stats on top of the base object so we have everything
                    activeHunter = { ...activeHunter, ...calculatedMock };
                    logDebug(`Final Stats: HP ${activeHunter.maxHp}, ATK ${activeHunter.attack}, DEF ${activeHunter.defense}`);
                }

                if (!activeHunter) return reply({ content: '❌ Error: No active hunter found.', ephemeral: true });

                // Attach to context
                ctx.dbUser = dbUser;
                ctx.activeHunter = activeHunter;

                return DungeonBreakService.start(ctx);
            }

            if (subcommand === 'give') {
                const targetUser = input.options.getUser('user');
                const resource = input.options.getString('resource');
                const amount = input.options.getInteger('amount');

                const dbUser = await User.findOne({ userId: targetUser.id });
                if (!dbUser) {
                    return reply({ content: `❌ User ${targetUser.tag} is not registered.`, ephemeral: true });
                }

                // Apply the resource
                switch (resource) {
                    case 'essence':
                        dbUser.essenceStones = (dbUser.essenceStones || 0) + amount;
                        break;
                    case 'gold':
                        dbUser.gold = (dbUser.gold || 0) + amount;
                        break;
                    case 'keys':
                        dbUser.gateKeys = (dbUser.gateKeys || 0) + amount;
                        break;
                    case 'xp':
                        dbUser.xp = (dbUser.xp || 0) + amount;
                        break;
                }

                await dbUser.save();

                const resourceName = {
                    essence: '💎 Essence Stones',
                    gold: '💰 Gold',
                    keys: '🔑 Gate Keys',
                    xp: '✨ XP'
                }[resource];

                const embed = SystemUI.createSystemEmbed(
                    '🎁 Resources Given',
                    `**Target:** ${targetUser.tag}\n**Resource:** ${resourceName}\n**Amount:** +${amount.toLocaleString()}`,
                    'SUCCESS_GREEN'
                );

                return reply({ embeds: [embed] });
            }

            if (subcommand === 'reset') {
                const targetUser = input.options.getUser('user');
                const dbUser = await User.findOne({ userId: targetUser.id });

                if (!dbUser) {
                    return reply({ content: `❌ User ${targetUser.tag} is not registered.`, ephemeral: true });
                }

                dbUser.pityCount = 0;
                await dbUser.save();

                return reply({
                    embeds: [SystemUI.createSystemEmbed(
                        '🔄 Pity Reset',
                        `Reset pity counter for **${targetUser.tag}** to 0.`,
                        'SYSTEM_BLUE'
                    )]
                });
            }

            if (subcommand === 'stats') {
                const totalUsers = await User.countDocuments();
                const totalGold = await User.aggregate([{ $group: { _id: null, total: { $sum: '$gold' } } }]);
                const totalEssence = await User.aggregate([{ $group: { _id: null, total: { $sum: '$essenceStones' } } }]);

                const embed = SystemUI.createSystemEmbed(
                    '📊 Server Statistics',
                    `**Total Players:** ${totalUsers}\n` +
                    `**Total Gold in Economy:** ${(totalGold[0]?.total || 0).toLocaleString()}\n` +
                    `**Total Essence Stones:** ${(totalEssence[0]?.total || 0).toLocaleString()}`,
                    'SYSTEM_BLUE'
                );

                return reply({ embeds: [embed] });
            }

        } catch (error) {
            console.error('[Dev] Error:', error);
            return reply({ content: '❌ An error occurred.', ephemeral: true });
        }
    }
};
