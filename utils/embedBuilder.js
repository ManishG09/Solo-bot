const { EmbedBuilder } = require('discord.js');
const CONSTANTS = require('./constants');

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
                value: `🎁 ${CONSTANTS.DAILY_LIMITS.HUNTS_NEW_PLAYER} hunts per day (for 24 hours)\n💰 ${CONSTANTS.REWARDS.STARTING_GOLD} starting gold`
            }
        )
        .setThumbnail(discordUser.displayAvatarURL?.() || null)
        .setColor('#0099ff')
        .setFooter({ text: 'Use /help for the full command list.' })
        .setTimestamp();
};

const createErrorEmbed = (message) => {
    return new EmbedBuilder()
        .setColor('#ff0000')
        .setTitle('❌ Error')
        .setDescription(message);
};

const createProfileEmbed = (dbUser, activeHunter, discordUser) => {
    const xpNext = dbUser.level * CONSTANTS.LEVELING.XP_PER_LEVEL;
    const totalWins = dbUser.totalWins || 0;
    const totalLosses = dbUser.totalLosses || 0;
    const totalBattles = totalWins + totalLosses;
    const winRate = totalBattles > 0
        ? ((totalWins / totalBattles) * 100).toFixed(1)
        : '0.0';

    const embed = new EmbedBuilder()
        .setTitle(`👤 Player: ${discordUser.username}`)
        .setThumbnail(discordUser.displayAvatarURL?.() || null)
        .setColor('#00ff00')
        .addFields(
            { name: '📊 Status', value: `**Level**: ${dbUser.level}\n**XP**: ${dbUser.xp} / ${xpNext}\n**Gold**: 💰 ${dbUser.gold}`, inline: true },
            { name: '⚔️ Battle Stats', value: `**Wins**: ${totalWins}\n**Losses**: ${totalLosses}\n**Win Rate**: ${winRate}%`, inline: true }
        );

    if (activeHunter) {
        embed.addFields(
            { name: '\u200B', value: ' ' }, // Spacer
            {
                name: `🏹 Active Hunter: ${activeHunter.emoji || '👤'} ${activeHunter.name}`,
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
    const dailyUsed = dbUser.dailyHuntsUsed || 0;
    const dailyLimit = dbUser.isNewPlayer ? CONSTANTS.DAILY_LIMITS.HUNTS_NEW_PLAYER : CONSTANTS.DAILY_LIMITS.HUNTS_NORMAL;
    embed.setFooter({ text: `Collection: ${collectionSize}/${CONSTANTS.COLLECTION.MAX_HUNTERS} hunters • Hunts Today: ${dailyUsed}/${dailyLimit}` });

    return embed;
};

const createShopEmbed = (dbUser) => {
    return new EmbedBuilder()
        .setTitle('🏪 Hunter Shop')
        .setDescription(`Welcome to the shop! You current balance: 💰 **${dbUser.gold}** gold.`)
        .addFields(
            {
                name: `1️⃣ Basic Pack - 💰 ${CONSTANTS.PACK_COSTS.BASIC} gold`,
                value: 'Contains 1 random hunter.\n• Common: 70%\n• Rare: 25%\n• Epic: 5%'
            },
            {
                name: `2️⃣ Premium Pack - 💰 ${CONSTANTS.PACK_COSTS.PREMIUM} gold`,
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
        .setThumbnail(null);
};

const getColorByType = (type) => {
    const colors = {
        'Fire': '#ff4757',
        'Water': '#1e90ff',
        'Nature': '#2ed573',
        'Light': '#ffa502',
        'Dark': '#2f3542'
    };
    return colors[type] || '#ffffff';
};

const createHuntPrepEmbed = (hunter, monster) => {
    return new EmbedBuilder()
        .setTitle('⚔️ A WILD CHALLENGER APPEARS')
        .setDescription(`You encountered a **${monster.name}**! Choose your next move wisely.`)
        .addFields(
            {
                name: `${hunter.emoji || '👤'} ${hunter.name}`,
                value: `❤️ **HP**: ${hunter.maxHp}\n⚔️ **ATK**: ${hunter.attack}\n🛡️ **DEF**: ${hunter.defense}\n⚡ **SPD**: ${hunter.speed}\n✨ **SP**: ${hunter.specialPower}`,
                inline: true
            },
            {
                name: 'VS',
                value: '\u200B',
                inline: true
            },
            {
                name: `${monster.emoji || '👾'} ${monster.name}`,
                value: `❤️ **HP**: ${monster.maxHp}\n⚔️ **ATK**: ${monster.attack}\n🛡️ **DEF**: ${monster.defense}\n⚡ **SPD**: ${monster.speed}\n✨ **SP**: ${monster.specialPower}`,
                inline: true
            }
        )
        .setColor(getColorByType(monster.type))
        .setFooter({ text: 'Reroll costs 50g • Fleeing is safe' });
};

const createBattleEmbed = (turnData, hunter, monster) => {
    const lastAction = turnData.actions[turnData.actions.length - 1];
    const { hunterHp, monsterHp, hunterSP, monsterSP } = lastAction;

    const hpBar = (current, max, color) => {
        const segments = 10;
        const filled = Math.max(0, Math.min(segments, Math.round((current / max) * segments)));
        const symbol = color === 'red' ? '🟥' : '🟦';
        const empty = '⬛';
        return symbol.repeat(filled) + empty.repeat(segments - filled);
    };

    const spBar = (current, max) => {
        const segments = 5;
        const filled = Math.max(0, Math.min(segments, Math.round((current / max) * segments)));
        return '🔸'.repeat(filled) + '🔹'.repeat(segments - filled);
    };

    const embed = new EmbedBuilder()
        .setTitle(`🥋 Battle Context: Turn ${turnData.turn}`)
        .addFields(
            {
                name: `${hunter.emoji || '👤'} ${hunter.name}`,
                value: `${hpBar(hunterHp, hunter.maxHp, 'blue')}\n❤️ **${hunterHp}** / ${hunter.maxHp}\n✨ ${spBar(hunterSP, hunter.specialPower)}`,
                inline: true
            },
            {
                name: `${monster.emoji || '👾'} ${monster.name}`,
                value: `${hpBar(monsterHp, monster.maxHp, 'red')}\n❤️ **${monsterHp}** / ${monster.maxHp}\n✨ ${spBar(monsterSP, monster.specialPower)}`,
                inline: true
            }
        )
        .setColor(lastAction.attacker === hunter.name ? '#00b894' : '#d63031');

    const logs = turnData.actions.map(a => {
        const icon = a.special ? '💥 ' : (a.dodged ? '💨 ' : '🗡️ ');
        const event = a.dodged ? '*dodged!*' : `hit for **${a.damage}**!`;
        return `${icon} **${a.attacker}** ${event}${a.special ? ' **(SPEC!)**' : ''}`;
    }).join('\n');

    embed.setDescription(`📜 **Combat Log:**\n${logs}`);

    return embed;
};

const createHuntResultEmbed = (winner, rewards, hunter, monster) => {
    const isWin = winner === 'hunter';

    const embed = new EmbedBuilder()
        .setTitle(isWin ? '🏆 HUNT SUCCESSFUL!' : '💀 HUNT FAILED')
        .setDescription(isWin
            ? `Fantastic work! You have slain the **${monster.name}**.`
            : `The **${monster.name}** was too much for you this time...`)
        .setColor(isWin ? '#2ecc71' : '#c0392b')
        .setThumbnail(isWin ? 'https://i.imgur.com/vH3H98E.png' : 'https://i.imgur.com/R8k7V1X.png');

    if (isWin) {
        embed.addFields(
            { name: '💰 Gold Earned', value: `+${rewards.gold}g`, inline: true },
            { name: '✨ XP Gained', value: `+${rewards.xp} XP`, inline: true }
        );
    } else {
        embed.addFields({ name: '🩹 Consolation', value: 'You earned 5g and 5 XP for trying.' });
    }

    embed.setFooter({ text: `Final Status: ${hunter.name} ❤️ ${hunter.hp} HP remaining` });

    return embed;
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
