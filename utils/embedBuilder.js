const { EmbedBuilder } = require('discord.js');

/**
 * Embed Builder Utility
 */

const createWelcomeEmbed = (discordUser, starter) => {
    return new EmbedBuilder()
        .setTitle('🎮 Welcome to Solo Leveling RPG!')
        .setDescription(`You received your first hunter: **${starter.name}** (${starter.rarity}) - Level 1`)
        .addFields(
            {
                name: 'Getting Started',
                value: '• Use `/hunt` to battle monsters\n• Earn XP and gold from battles\n• Level up your hunters\n• Collect more hunters from `/shop`'
            },
            {
                name: 'New Player Bonus',
                value: '🎁 20 hunts per day (for 24 hours)\n💰 100 starting gold'
            }
        )
        .setThumbnail(discordUser.displayAvatarURL?.() || null)
        .setColor('#0099ff')
        .setFooter({ text: 'Use /help for the full command list.' })
        .setTimestamp();
};

/**
 * Generic Error Embed
 */
const createErrorEmbed = (message) => {
    return new EmbedBuilder()
        .setColor('#ff0000')
        .setTitle('❌ Error')
        .setDescription(message);
};

const createProfileEmbed = (dbUser, activeHunter, discordUser) => {
    const xpNext = dbUser.level * 100;
    const totalBattles = dbUser.totalWinsAllTime + dbUser.totalLossesAllTime;
    const winRate = totalBattles > 0
        ? ((dbUser.totalWinsAllTime / totalBattles) * 100).toFixed(1)
        : '0.0';

    const embed = new EmbedBuilder()
        .setTitle(`👤 Player: ${discordUser.username}`)
        .setThumbnail(discordUser.displayAvatarURL?.() || null)
        .setColor('#00ff00')
        .addFields(
            { name: '📊 Status', value: `**Level**: ${dbUser.level}\n**XP**: ${dbUser.xp} / ${xpNext}\n**Gold**: 💰 ${dbUser.gold}`, inline: true },
            { name: '⚔️ Battle Stats', value: `**Wins**: ${dbUser.totalWinsAllTime}\n**Losses**: ${dbUser.totalLossesAllTime}\n**Win Rate**: ${winRate}%`, inline: true }
        );

    if (activeHunter) {
        embed.addFields(
            { name: '\u200B', value: ' ' }, // Spacer
            {
                name: `🏹 Active Hunter: ${activeHunter.emoji} ${activeHunter.name}`,
                value: `**Level**: ${activeHunter.level}\n**HP**: ${activeHunter.maxHp} | **ATK**: ${activeHunter.attack} | **DEF**: ${activeHunter.defense}\n**SPD**: ${activeHunter.speed} | **SP**: ${activeHunter.specialPower}`
            },
            {
                name: `✨ Special: ${activeHunter.specialAbility?.name || 'None'}`,
                value: `${activeHunter.specialAbility?.description || 'N/A'}`,
                inline: false
            }
        );
    }

    const collectionSize = dbUser.hunters ? dbUser.hunters.length : 0;
    embed.setFooter({ text: `Collection: ${collectionSize}/10 hunters • Hunts Today: ${dbUser.dailyHuntsCount}/10` });

    return embed;
};

const createShopEmbed = (dbUser) => {
    return new EmbedBuilder()
        .setTitle('🏪 Hunter Shop')
        .setDescription(`Welcome to the shop! You current balance: 💰 **${dbUser.gold}** gold.`)
        .addFields(
            {
                name: '1️⃣ Basic Pack - 💰 200 gold',
                value: 'Contains 1 random hunter.\n• Common: 70%\n• Rare: 25%\n• Epic: 5%'
            },
            {
                name: '2️⃣ Premium Pack - 💰 500 gold',
                value: 'Contains 1 random hunter. Guaranteed Rare or better chance!\n• Common: 50%\n• Rare: 40%\n• Epic: 10%'
            }
        )
        .setColor('#f1c40f')
        .setFooter({ text: 'Use /shop buy [basic/premium] or !shop buy [basic/premium]' });
};

const createPackOpeningEmbed = (hunter) => {
    const color = {
        'Common': '#95a5a6',
        'Rare': '#3498db',
        'Epic': '#9b59b6'
    }[hunter.rarity] || '#ffffff';

    return new EmbedBuilder()
        .setTitle('✨ Pack Opened!')
        .setDescription(`You received: **${hunter.emoji} ${hunter.name}**!`)
        .addFields(
            { name: 'Rarity', value: hunter.rarity, inline: true },
            { name: 'Type', value: hunter.type, inline: true },
            { name: 'Stats', value: `HP: ${hunter.maxHp} | ATK: ${hunter.attack} | DEF: ${hunter.defense}\nSPD: ${hunter.speed} | SP: ${hunter.specialPower}` }
        )
        .setColor(color)
        .setThumbnail(null); // Could add hunter image here
};

const createHuntPrepEmbed = (hunter, monster) => {
    return new EmbedBuilder()
        .setTitle('🏹 Hunt Preparation')
        .setDescription('A wild monster appears! Prepare for battle.')
        .addFields(
            {
                name: `👤 Hunter: ${hunter.name}`,
                value: `HP: ${hunter.maxHp} | ATK: ${hunter.attack} | DEF: ${hunter.defense}`,
                inline: true
            },
            {
                name: `👾 Monster: ${monster.name}`,
                value: `HP: ${monster.maxHp} | ATK: ${monster.attack} | DEF: ${monster.defense}`,
                inline: true
            }
        )
        .setColor('#34495e')
        .setFooter({ text: 'React with buttons below to start, flee, or reroll (50g).' });
};

const createBattleEmbed = (turnData, hunter, monster) => {
    // Simple HP bar helper
    const hpBar = (current, max) => {
        const segments = 10;
        const filled = Math.max(0, Math.min(segments, Math.round((current / max) * segments)));
        return '🟩'.repeat(filled) + '⬜'.repeat(segments - filled);
    };

    const embed = new EmbedBuilder()
        .setTitle(`⚔️ Battle: Turn ${turnData.turn}`)
        .addFields(
            {
                name: `${hunter.emoji} ${hunter.name}`,
                value: `${hpBar(turnData.hunterHp, hunter.maxHp)}\n${turnData.hunterHp}/${hunter.maxHp} HP`,
                inline: true
            },
            {
                name: `${monster.emoji || '👾'} ${monster.name}`,
                value: `${hpBar(turnData.monsterHp, monster.maxHp)}\n${turnData.monsterHp}/${monster.maxHp} HP`,
                inline: true
            }
        )
        .setColor('#e74c3c');

    // Add recent logs
    const logs = turnData.actions.map(a => `${a.attacker} dealt ${a.damage} damage to ${a.defender}${a.dodged ? ' (DODGED!)' : ''}${a.special ? ' (SPECIAL!)' : ''}`).join('\n');
    embed.setDescription(logs || 'Waiting for first action...');

    return embed;
};

const createHuntResultEmbed = (winner, rewards, hunter, monster) => {
    const isWin = winner === 'hunter';
    return new EmbedBuilder()
        .setTitle(isWin ? '🏆 Victory!' : '💀 Defeat...')
        .setDescription(isWin ? `You successfully hunted the ${monster.name}!` : `The ${monster.name} was too strong...`)
        .addFields(
            { name: 'Rewards', value: `💰 Gold: ${rewards.gold}\n✨ XP: ${rewards.xp}` }
        )
        .setColor(isWin ? '#2ecc71' : '#c0392b')
        .setFooter({ text: `Final Stats: ${hunter.name} at ${hunter.hp} HP.` });
};

const createHuntersListEmbed = (dbUser, page = 0) => {
    const huntersPerPage = 10;
    const start = page * huntersPerPage;
    const end = start + huntersPerPage;
    const totalPages = Math.ceil(dbUser.hunters.length / huntersPerPage);

    const hunterList = dbUser.hunters.slice(start, end).map(h => {
        const isActive = h.hunterId === dbUser.activeHunterId ? '✅ ' : '▫️ ';
        return `${isActive}**${h.name}** (Lvl ${h.level}) - ${h.rarity}\nID: \`${h.hunterId}\``;
    }).join('\n\n');

    return new EmbedBuilder()
        .setTitle('🎒 Your Hunter Collection')
        .setDescription(hunterList || 'No hunters found.')
        .setColor('#3498db')
        .setFooter({ text: `Page ${page + 1}/${totalPages} • Use /switch [id] to change active hunter.` });
};

module.exports = {
    createWelcomeEmbed,
    createErrorEmbed,
    createProfileEmbed,
    createShopEmbed,
    createPackOpeningEmbed,
    createHuntPrepEmbed,
    createBattleEmbed,
    createHuntResultEmbed,
    createHuntersListEmbed
};
