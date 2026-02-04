const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const SystemUI = require('../services/systemUI');
const CONSTANTS = require('../utils/constants');

module.exports = {
    name: 'help',
    description: 'Display all available commands and game information',
    slashData: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Display all available commands and game information')
        .addStringOption(option =>
            option.setName('category')
                .setDescription('Get help for a specific category')
                .setRequired(false)
                .addChoices(
                    { name: 'Getting Started', value: 'start' },
                    { name: 'Battle System', value: 'battle' },
                    { name: 'Shadow Army', value: 'shadows' }
                )),

    async execute(ctx) {
        const { isInteraction, input, args, reply } = ctx;

        let category = null;
        if (isInteraction) {
            category = input.options.getString('category');
        } else if (args.length > 0) {
            category = args[0].toLowerCase();
        }

        if (category === 'start') {
            return reply({ embeds: [createGettingStartedEmbed()] });
        } else if (category === 'battle') {
            return reply({ embeds: [createBattleSystemEmbed()] });
        } else if (category === 'shadows') {
            return reply({ embeds: [createShadowsEmbed()] });
        }

        // Default: Show all commands
        const embed = SystemUI.createSystemEmbed(
            '📚 System Guide',
            'Accessing internal database... Command list retrieved.',
            'SYSTEM_BLUE'
        );

        embed.addFields(
            { name: '🎮 Getting Started', value: '`/start` - Begin your journey\n`/profile` - View your hunter status\n`/help [category]` - Detailed guides' },
            { name: '⚔️ Combat', value: '`/hunt` - Hunt monsters (costs 10 ⚡)\n`/gate` - Enter dungeon gates (boss battles)' },
            { name: '🎒 Inventory', value: '`/inv` - View hunters or equipment\n`/select` - Switch active hunter\n`/equip` - Manage equipment' },
            { name: '👻 Necromancy', value: '`/arise` - Extract shadow from defeated bosses (Lv.5+)\n`/shadow` - Manage shadow squad' },
            { name: '🎲 Gacha', value: '`/draw` - Summon hunters (100 stones)\n`/ascend` - Power up duplicates' },
            { name: '📈 Progression', value: '`/daily` - Daily quests (rank-scaled)\n`/rankup` - Advance association rank\n`/tower` - Challenge tower floors' },
            { name: '🏆 Rankings', value: '`/leaderboard` - View global rankings' }
        ).setFooter({ text: 'Use /help [category] for more details.' });

        return reply({ embeds: [embed] });
    }
};

function createGettingStartedEmbed() {
    return SystemUI.createSystemEmbed(
        '🎮 Getting Started',
        SystemUI.createHeader('New Hunter Guide') +
        '\n**1. Awaken**: Use `/start` to begin the tutorial.\n**2. Choose Class**: Select Mage, Assassin, Tank, or Fighter.\n**3. Hunt**: Use `/hunt` to battle monsters and earn gold/XP.\n**4. Gates**: Use `/gate` to challenge dungeon bosses.\n**5. Arise**: Extract shadows from bosses to build your army!',
        'SUCCESS_GREEN'
    );
}

function createBattleSystemEmbed() {
    return new EmbedBuilder()
        .setTitle('⚔️ Battle System')
        .setDescription('Master the combat mechanics to become the strongest hunter!')
        .setColor('#ff0000')
        .addFields(
            {
                name: '🎯 Type Effectiveness',
                value: '**Strong (1.5x):** Fire→Nature, Water→Fire, Nature→Water, Light→Dark, Dark→Light\n**Weak (0.67x):** Reverse of above'
            },
            {
                name: '⚡ Speed Mechanics',
                value: '• Faster attacks first\n• +10 speed = 30% double attack chance\n• Dodge: +2% per 5 speed (max 20%)'
            },
            {
                name: '✨ Special Abilities',
                value: '• Each hunter has a unique ability\n• Uses SP (Special Power)\n• 20% proc rate, SP regens 10%/turn'
            },
            {
                name: '⚡ Stamina System',
                value: `• **10 stamina** per hunt\n• Base: 100 + (level × 5)\n• Regens 1 per 5 minutes\n• Used for hunts and gates`
            }
        )
        .setFooter({ text: 'Tip: Build your shadow army from gate bosses!' });
}

function createShadowsEmbed() {
    return new EmbedBuilder()
        .setTitle('👻 Shadow Army (Arise System)')
        .setDescription('Extract shadows from defeated bosses to build your army!')
        .setColor('#9b59b6')
        .addFields(
            {
                name: '🔓 Unlock Requirement',
                value: 'Reach **Level 5** to unlock the Arise ability.'
            },
            {
                name: '💀 How to Extract Shadows',
                value: '1. Defeat a boss in `/gate`\n2. Use `/arise` to attempt extraction\n3. 50% base success rate\n4. First arise is guaranteed!'
            },
            {
                name: '👥 Shadow Stats',
                value: '• Shadows retain 70% of monster HP\n• Keep original attack/defense\n• Stored in your profile'
            },
            {
                name: '🔑 Gate Keys',
                value: '• Earn keys from `/hunt` (20% drop rate)\n• Use keys to enter `/gate`\n• Higher rank = harder gates'
            }
        )
        .setFooter({ text: 'Use /profile to see your shadow army!' });
}

