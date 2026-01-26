const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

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
                    { name: 'Hunters & Collection', value: 'hunters' },
                    { name: 'Economy & Shop', value: 'economy' }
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
        } else if (category === 'hunters') {
            return reply({ embeds: [createHuntersEmbed()] });
        } else if (category === 'economy') {
            return reply({ embeds: [createEconomyEmbed()] });
        }

        // Default: Show all commands
        const embed = new EmbedBuilder()
            .setTitle('📚 Solo Leveling RPG - Help Guide')
            .setDescription('Welcome to Solo Leveling RPG! Here are all available commands:')
            .setColor('#0099ff')
            .addFields(
                {
                    name: '🎮 Getting Started',
                    value: '`/start` - Begin your journey as a Hunter\n`/profile [@user]` - View player stats and active hunter\n`/help [category]` - Show this help menu'
                },
                {
                    name: '⚔️ Battle & Hunting',
                    value: '`/hunt` - Battle a random monster for rewards\n`/switch [id]` - Change your active hunter'
                },
                {
                    name: '👥 Collection',
                    value: '`/hunters` - View your hunter collection\n`/leaderboard` - View top players'
                },
                {
                    name: '🏪 Shop & Economy',
                    value: '`/shop list` - View available packs\n`/shop buy [basic/premium]` - Purchase a hunter pack'
                },
                {
                    name: '📖 Detailed Help',
                    value: 'Use `/help [category]` for detailed information:\n• `start` - Getting started guide\n• `battle` - Battle mechanics\n• `hunters` - Hunter management\n• `economy` - Gold and shop system'
                }
            )
            .setFooter({ text: 'Tip: You can use ! prefix for all commands (e.g., !hunt)' })
            .setTimestamp();

        return reply({ embeds: [embed] });
    }
};

function createGettingStartedEmbed() {
    return new EmbedBuilder()
        .setTitle('🎮 Getting Started')
        .setDescription('Welcome to Solo Leveling RPG! Here\'s how to begin your journey:')
        .setColor('#00ff00')
        .addFields(
            {
                name: '1️⃣ Start Your Journey',
                value: 'Use `/start` to register and receive your first hunter with 100 gold.'
            },
            {
                name: '2️⃣ Battle Monsters',
                value: 'Use `/hunt` to battle monsters. Win battles to earn gold and XP!'
            },
            {
                name: '3️⃣ Level Up',
                value: 'Both you and your hunters gain XP from battles. Level up to increase stats!'
            },
            {
                name: '4️⃣ Expand Collection',
                value: 'Use `/shop` to buy hunter packs with your earned gold.'
            },
            {
                name: '🎁 New Player Bonus',
                value: 'For your first 24 hours, you get **20 hunts per day** instead of 10!'
            },
            {
                name: '⚡ Quick Tips',
                value: '• Check `/profile` to see your stats\n• Use `/hunters` to view your collection\n• Switch hunters with `/switch [id]`\n• Type effectiveness matters in battles!'
            }
        )
        .setFooter({ text: 'Use /help battle to learn about combat mechanics' });
}

function createBattleSystemEmbed() {
    return new EmbedBuilder()
        .setTitle('⚔️ Battle System')
        .setDescription('Master the combat mechanics to become the strongest hunter!')
        .setColor('#ff0000')
        .addFields(
            {
                name: '🎯 Type Effectiveness',
                value: '**Strong Against (1.5x damage):**\n🔥 Fire > 🌿 Nature\n💧 Water > 🔥 Fire\n🌿 Nature > 💧 Water\n✨ Light > 🌑 Dark\n🌑 Dark > ✨ Light\n\n**Weak Against (0.67x damage):**\nReverse of the above'
            },
            {
                name: '⚡ Speed Mechanics',
                value: '• Faster hunter attacks first\n• +10 speed difference = 30% chance for double attack\n• Defender gets dodge chance: +2% per 5 speed (max 20%)'
            },
            {
                name: '✨ Special Abilities',
                value: '• Each hunter has a unique special ability\n• Costs SP (Special Power) to use\n• 20% proc rate by default\n• SP regenerates 10% per turn'
            },
            {
                name: '💪 Damage Calculation',
                value: 'Base Damage = (ATK × 0.8) + random(1-10)\nFinal Damage = (Base - DEF × 0.5) × Type Multiplier'
            },
            {
                name: '⏱️ Cooldowns',
                value: 'After each hunt, your hunter needs rest:\n• 1st hunt: 45 min\n• 2nd consecutive: 60 min\n• 3rd consecutive: 75 min\n• 4th+ consecutive: 90 min\n\n*Cooldown resets after it expires*'
            },
            {
                name: '📊 Battle Limits',
                value: '• Max 12 turns per battle\n• If time runs out, highest HP% wins\n• Daily limit: 10 hunts (20 for new players)'
            }
        )
        .setFooter({ text: 'Tip: Choose hunters with type advantage for easier wins!' });
}

function createHuntersEmbed() {
    return new EmbedBuilder()
        .setTitle('👥 Hunters & Collection')
        .setDescription('Learn how to manage your hunter collection!')
        .setColor('#9b59b6')
        .addFields(
            {
                name: '🎒 Collection Limit',
                value: 'You can own up to **50 hunters** at once.'
            },
            {
                name: '⭐ Rarity Tiers',
                value: '**Common** - Basic stats\n**Rare** - Better stats and abilities\n**Epic** - Highest stats and powerful abilities'
            },
            {
                name: '📈 Leveling',
                value: 'Hunters gain XP from battles and level up automatically.\n\n**Stat Gains per Level:**\n• HP: +15\n• ATK: +3\n• DEF: +2\n• SPD: +1\n• SP: +2'
            },
            {
                name: '🔄 Switching Hunters',
                value: 'Use `/switch [id]` to change your active hunter.\n• 10 minute cooldown between switches\n• Resets consecutive hunt counter\n• Find hunter IDs with `/hunters`'
            },
            {
                name: '📋 View Collection',
                value: 'Use `/hunters` to see all your hunters with their stats and IDs.'
            },
            {
                name: '💡 Strategy Tips',
                value: '• Keep hunters of different types for type advantage\n• Level up multiple hunters for variety\n• Epic hunters are rare but powerful!'
            }
        )
        .setFooter({ text: 'Use /profile to see your active hunter details' });
}

function createEconomyEmbed() {
    return new EmbedBuilder()
        .setTitle('💰 Economy & Shop')
        .setDescription('Learn about gold, rewards, and the shop system!')
        .setColor('#f1c40f')
        .addFields(
            {
                name: '💵 Earning Gold',
                value: '**Battle Wins:** 15-70 gold (scales with monster level)\n**Battle Losses:** 5 gold (consolation)\n**Starting Gold:** 100 gold'
            },
            {
                name: '📦 Hunter Packs',
                value: '**Basic Pack (200g):**\n• Common: 70%\n• Rare: 25%\n• Epic: 5%\n\n**Premium Pack (500g):**\n• Common: 50%\n• Rare: 40%\n• Epic: 10%'
            },
            {
                name: '🛒 Shop Commands',
                value: '`/shop list` - View available packs\n`/shop buy basic` - Buy basic pack\n`/shop buy premium` - Buy premium pack'
            },
            {
                name: '🎲 Reroll Monster',
                value: 'During hunt preparation, you can reroll for a different monster for **50 gold**.'
            },
            {
                name: '✨ Experience Points',
                value: '**Battle Wins:** 20 + (monster level × 10) XP\n**Battle Losses:** 5 XP\n**Level Up:** Requires (level × 100) XP'
            },
            {
                name: '💡 Economy Tips',
                value: '• Save gold for premium packs for better hunters\n• Win battles to maximize gold income\n• Don\'t reroll unless necessary\n• Higher level monsters give more rewards'
            }
        )
        .setFooter({ text: 'Use /shop to start collecting hunters!' });
}
