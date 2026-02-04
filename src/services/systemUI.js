const { EmbedBuilder, AttachmentBuilder } = require('discord.js');
const { COLORS, ICONS, ASSETS } = require('../utils/constants');

const createSystemEmbed = (title, description, colorKey = 'SYSTEM_BLUE') => {
    return new EmbedBuilder()
        .setTitle(title)
        .setDescription(description)
        .setColor(COLORS[colorKey] || COLORS.SYSTEM_BLUE)
        .setFooter({ text: 'The System', iconURL: 'https://i.imgur.com/7Y8Z8Zz.png' }); // Placeholder system icon
};

const createHeader = (text) => {
    return `\`\`\`ini\n[SYSTEM] ${text}\n\`\`\``;
};

const createProgressBar = (current, max, length = 10) => {
    const safeCurrent = Number(current) || 0;
    const safeMax = Math.max(1, Number(max) || 1);
    const percent = Math.max(0, Math.min(1, safeCurrent / safeMax));
    const filled = Math.floor(percent * length);
    const empty = length - filled;
    return '█'.repeat(filled) + '░'.repeat(empty);
};

const createProgressBar2 = (current, max, length = 12, color = 'green') => {
    const safeCurrent = Number(current) || 0;
    const safeMax = Math.max(1, Number(max) || 1);
    const percent = Math.max(0, Math.min(1, safeCurrent / safeMax));
    const filled = Math.floor(percent * length);
    const empty = length - filled;
    const icons = {
        green: { filled: '█', empty: '░' },
        blue: { filled: '█', empty: '░' },
        red: { filled: '█', empty: '░' }
    };
    const set = icons[color] || icons.green;
    return set.filled.repeat(filled) + set.empty.repeat(empty);
};

const buildNarrativeLines = (turnData, hunter, monster) => {
    const events = turnData.events || [];
    const lines = [];

    if (turnData.speedAnnouncement) {
        lines.push(`⚡ ${turnData.speedAnnouncement}`);
    }

    const joined = events.join(' ');
    const hunterName = hunter?.name || 'Hunter';
    const monsterName = monster?.name || 'Enemy';

    if (/CRITICAL HIT/i.test(joined)) {
        lines.push(`🩸 Critical! ${hunterName} strikes with overwhelming force.`);
    } else if (/missed|dodged/i.test(joined)) {
        lines.push(`💨 The attack slips past — no damage lands.`);
    } else if (/stunned/i.test(joined)) {
        lines.push(`💫 The target is staggered and loses control.`);
    } else if (/burning|burn/i.test(joined)) {
        lines.push(`🔥 Flames bite deep into ${monsterName}.`);
    } else if (/poison/i.test(joined)) {
        lines.push(`☠️ Poison spreads through ${monsterName}.`);
    } else if (/enraged/i.test(joined)) {
        lines.push(`🔥 ${monsterName} erupts in rage!`);
    }

    if (lines.length === 0 && events.length > 0) {
        lines.push(`⚔️ ${hunterName} and ${monsterName} clash in a flurry of blows.`);
    }

    return lines.slice(0, 3);
};

const createRichCombatEmbed = (turnData, hunter, monster) => {
    // Get the latest state from the last action
    const actions = turnData.actions || [];
    const lastAction = actions.length > 0 ? actions[actions.length - 1] : {};

    // Support both currentHp and hp properties
    const hunterHp = lastAction.hunterHp ?? hunter.currentHp ?? hunter.hp ?? hunter.maxHp;
    const hunterSP = lastAction.hunterSP ?? hunter.mana ?? hunter.specialPower ?? 0;
    const hunterMaxSP = hunter.maxMana ?? hunter.specialPower ?? 100;

    const monsterHp = lastAction.monsterHp ?? monster.currentHp ?? monster.hp ?? monster.maxHp;
    const monsterSP = lastAction.monsterSP ?? monster.mana ?? monster.specialPower ?? 0;
    const monsterMaxSP = monster.maxMana ?? monster.specialPower ?? 100;

    const embed = new EmbedBuilder()
        .setColor(COLORS.SYSTEM_BLUE)
        .setTitle('DUNGEON ENCOUNTER')
        .setDescription(createHeader(`ROUND ${turnData.turn}`));

    // Hunter Section
    const hRank = hunter.rarity || 'Common';
    const hLevel = hunter.level || 1;
    const hType = hunter.element || hunter.type || 'None';
    const hTypeEmoji = ICONS[hType.toUpperCase()] || '';

    embed.addFields({
        name: `**${hRank}** ${hunter.name} \`Lvl ${hLevel}\` ${hTypeEmoji}`,
        value: `HP **${hunterHp} / ${hunter.maxHp}**  |  SP **${hunterSP} / ${hunterMaxSP}**\n` +
            `ATK: **${hunter.attack}**  |  DEF: **${hunter.defense}**  |  SPD: **${hunter.speed}**\n` +
            `${createProgressBar2(hunterHp, hunter.maxHp, 15, 'green')}\n` +
            `${createProgressBar2(hunterSP, hunterMaxSP, 15, 'blue')}`,
        inline: false
    });

    // Separator
    embed.addFields({ name: '\u200B', value: '----------------------------------------' });

    // Monster Section
    const mRank = monster.isBoss ? 'BOSS' : (monster.rarity || 'MOB');
    const mLevel = monster.level || 1;
    const mType = monster.element || monster.type || 'None';
    const mTypeEmoji = ICONS[mType.toUpperCase()] || '';

    embed.addFields({
        name: `**${mRank}** ${monster.name} \`Lvl ${mLevel}\` ${mTypeEmoji}`,
        value: `HP **${monsterHp} / ${monster.maxHp}**  |  SP **${monsterSP} / ${monsterMaxSP}**\n` +
            `ATK: **${monster.attack}**  |  DEF: **${monster.defense}**  |  SPD: **${monster.speed}**\n` +
            `${createProgressBar2(monsterHp, monster.maxHp, 15, 'red')}\n` +
            `${createProgressBar2(monsterSP, monsterMaxSP, 15, 'blue')}`,
        inline: false
    });

    // Narrative Highlight
    const narrative = buildNarrativeLines(turnData, hunter, monster);
    if (narrative.length > 0) {
        embed.addFields({
            name: '📖 Battle Narrative',
            value: narrative.map(line => `*${line}*`).join('\n'),
            inline: false
        });
    }

    // Round Log (Condensed)
    const condenseEvents = (events, hunterName, monsterName, speedAnnouncement) => {
        const lines = [];

        if (speedAnnouncement) {
            lines.push(`SPEED: ${speedAnnouncement}`);
        }

        const statusLine = events.find(e => /^\[(BURN|POISON|BLEED|SLOW|STUN|CURSE|REGEN|HEAL|LIFESTEAL|ENRAGE|MISS)\]/i.test(e));
        if (statusLine) {
            lines.push(`STATUS: ${statusLine}`);
        }

        const damageToMonster = events.find(e =>
            /inflicting\s+\d+\s+\w+\s+damage\s+to\s+/i.test(e)
        );
        const damageToHunter = events.find(e =>
            /inflicting\s+\d+\s+\w+\s+damage\s+to\s+/i.test(e) && /to\s+/.test(e)
        );

        if (damageToMonster) {
            lines.push(`HUNTER: ${damageToMonster.replace(/^[+-]\s*/, '')}`);
        }

        const enemyLine = events.find(e =>
            /attacks!/i.test(e) && !e.includes(hunterName)
        );
        if (enemyLine) {
            const enemyDamage = events.find(e => /inflicting\s+\d+\s+\w+\s+damage\s+to\s+/i.test(e) && e.includes(hunterName));
            if (enemyDamage) {
                lines.push(`ENEMY: ${enemyDamage.replace(/^[+-]\s*/, '')}`);
            } else {
                lines.push(`ENEMY: ${enemyLine.replace(/^[+-]\s*/, '')}`);
            }
        }

        return lines.filter(Boolean).slice(0, 4);
    };

    let logEntries = '';
    if (turnData.events && turnData.events.length > 0) {
        const condensed = condenseEvents(turnData.events, hunter.name, monster.name, turnData.speedAnnouncement);
        logEntries = condensed.join('\n');
    } else if (actions.length > 0) {
        logEntries = actions.map(action => {
            if (action.isNote) return `NOTE: ${action.message}`;
            const attackerName = action.attacker;
            const targetName = (attackerName === hunter.name) ? monster.name : hunter.name;
            let entry = `${attackerName} strikes ${targetName} for ${action.damage} damage`;
            if (action.dodged) entry = `${attackerName} missed; ${targetName} dodged`;
            if (action.special) entry = `${attackerName} uses special for ${action.damage} damage`;
            return entry;
        }).join('\n');
    }

    if (!logEntries && turnData.speedAnnouncement) {
        logEntries = `SPEED: ${turnData.speedAnnouncement}`;
    }

    embed.addFields({ name: `ROUND ${turnData.turn}`, value: logEntries || 'Computing...' });

    return embed;
};

const createBattleUpdateEmbed = async (turn, battleState, options = {}) => {
    // Legacy support: if 3rd arg is buffer, treat it as such
    let imageBuffer = null;
    let fileName = options.fileName || `battle_${Date.now()}.png`;
    let includeFile = true;

    if (Buffer.isBuffer(options)) {
        imageBuffer = options;
        fileName = `battle_${Date.now()}.png`;
    } else {
        imageBuffer = options.imageBuffer;
        if (options.includeFile !== undefined) includeFile = options.includeFile;
    }

    // If no buffer passed, use cached image if available
    if (!imageBuffer && battleState.lastImage) {
        imageBuffer = battleState.lastImage;
    }

    const embed = createRichCombatEmbed(
        battleState.turnLog[battleState.turnLog.length - 1],
        battleState.player,
        battleState.enemies[0]
    );

    // Only set image if we actually have a buffer
    const hasImage = !!imageBuffer;
    if (fileName && hasImage) {
        embed.setImage(`attachment://${fileName}`);
    }

    if (includeFile && imageBuffer) {
        const attachment = new AttachmentBuilder(imageBuffer, { name: fileName });
        return { embeds: [embed], files: [attachment], components: [] };
    } else {
        return { embeds: [embed], components: [] };
    }
};

/**
 * Creates a result embed for the end of a battle
 * @param {string} winner - 'hunter' or 'monster'
 * @param {Object} rewards - { xp, gold, item? }
 * @param {Object} hunter - Hunter with current hp
 * @param {Object} monster - Monster fought
 * @returns {EmbedBuilder}
 */
const createResultEmbed = (winner, rewards, hunter, monster) => {
    const isWin = winner === 'hunter';
    const embed = new EmbedBuilder()
        .setTitle(isWin ? 'VICTORY!' : 'DEFEAT...')
        .setColor(isWin ? COLORS.SUCCESS_GREEN : COLORS.DANGER_RED)
        .setDescription(createHeader(isWin ? 'Target Eliminated' : 'Hunter Downed'))
        .setThumbnail(isWin ? 'https://i.imgur.com/vHmW5oR.png' : 'https://i.imgur.com/GghS5vO.png'); // Victory/Defeat icons

    // Stats Section
    embed.addFields({
        name: `Hunter: ${hunter.name}`,
        value: `HP: **${hunter.hp} / ${hunter.maxHp}**\n${createProgressBar2(hunter.hp, hunter.maxHp, 10, isWin ? 'green' : 'red')}`,
        inline: true
    });

    embed.addFields({
        name: `Target: ${monster.name}`,
        value: `Level: **${monster.level}**\nType: **${monster.type}**`,
        inline: true
    });

    // Rewards Section
    if (isWin) {
        let rewardText = `Gold: **${rewards.gold}**\nXP: **${rewards.xp}**`;
        if (rewards.essenceStones) rewardText += `\nEssence: **${rewards.essenceStones}**`;
        if (rewards.item) rewardText += `\nItem: **${rewards.item.rarity} ${rewards.item.name}**`;

        embed.addFields({ name: 'Rewards', value: rewardText, inline: false });
    } else {
        embed.addFields({ name: 'Penalty', value: 'No rewards obtained for failed missions.', inline: false });
    }

    return embed;
};

const createHunterEmbed = (user, hunter, bonuses = {}, options = {}) => {
    const { ICONS } = require('../utils/constants');

    // Calculate total stats including equipment bonuses
    const str = (hunter.str || 10) + (bonuses.str || 0);
    const vit = (hunter.vit || 10) + (bonuses.vit || 0);
    const agi = (hunter.agi || 10) + (bonuses.agi || 0);
    const int = (hunter.int || 10) + (bonuses.int || 0);
    const per = (hunter.per || 10) + (bonuses.per || 0);

    // Calculate approx CP for display
    const cp = Math.floor((hunter.attack + hunter.defense + hunter.speed + hunter.maxHp + (hunter.specialPower || 0)) / 2 + (hunter.level * 10));

    // Equipment Display Helpers
    const getEquipName = (type) => {
        // Find item in user inventory that is equipped to this hunter and matches type
        const equipped = user.inventory.find(i => i.isEquipped && i.equippedTo === hunter.instanceId && i.type === type);
        return equipped ? `[${equipped.rarity}] ${equipped.name}` : 'None';
    };

    const embed = new EmbedBuilder()
        .setTitle(`${hunter.emoji || ''} ${hunter.name}`.trim())
        .setDescription(`**Level ${hunter.level}** | ${hunter.rarity} ${hunter.jobClass || 'Fighter'}`)
        .setColor(COLORS.SYSTEM_BLUE)
        .addFields(
            { name: 'Combat Power', value: `CP **${cp.toLocaleString()}**`, inline: true },
            { name: 'Core Stats', value: `HP: **${hunter.maxHp}**\nATK: **${hunter.attack}**\nDEF: **${hunter.defense}**\nSPD: **${hunter.speed}**`, inline: true },
            { name: 'Attributes', value: `STR: **${str}** ${bonuses.str ? `(+${bonuses.str})` : ''}\nVIT: **${vit}** ${bonuses.vit ? `(+${bonuses.vit})` : ''}\nAGI: **${agi}** ${bonuses.agi ? `(+${bonuses.agi})` : ''}\nINT: **${int}** ${bonuses.int ? `(+${bonuses.int})` : ''}\nPER: **${per}** ${bonuses.per ? `(+${bonuses.per})` : ''}`, inline: true },
            { name: 'Signature Skill', value: hunter.signatureSkill && hunter.signatureSkill.name ? `**${hunter.signatureSkill.name}**` : (hunter.level >= 10 ? '*Available to Learn*' : '*Unlock at Lv 10*'), inline: false },
            { name: 'Equipment', value: `Weapon: ${getEquipName('Weapon')}\nArmor: ${getEquipName('Armor')}\nAccessory: ${getEquipName('Accessory')}`, inline: false }
        )
        .setFooter({ text: `Instance ID: ${hunter.instanceId}` });

    if (options.thumbnailUrl) {
        embed.setThumbnail(options.thumbnailUrl);
    }

    const finalImageUrl = options.imageUrl || ASSETS?.DEFAULT_BATTLE_IMAGE || null;
    if (finalImageUrl) {
        embed.setImage(finalImageUrl);
    }

    return embed;
};

const createStatusEmbed = (dbUser, activeHunter, discordUser, staminaData, xpNeeded, hunterStats = null, playerCP = 0) => {
    const currentRank = dbUser.associationRank || 'E';
    const rankCaps = { 'E': 125, 'D': 250, 'C': 500, 'B': 1000, 'A': 2000, 'S': 5000 };
    const ceiling = rankCaps[currentRank] || 125;

    const totalStats = (dbUser.stats.strength || 10) +
        (dbUser.stats.vitality || 10) +
        (dbUser.stats.agility || 10) +
        (dbUser.stats.intelligence || 10) +
        (dbUser.stats.perception || 10);

    const embed = new EmbedBuilder()
        .setTitle(`Hunter Profile: ${discordUser.username}`)
        .setColor(COLORS.SYSTEM_BLUE)
        .setThumbnail(discordUser.displayAvatarURL())
        .setDescription(
            createHeader(`${currentRank}-RANK HUNTER`) +
            `\n**Combat Power (CP)**: \`${playerCP.toLocaleString()}\``
        );

    // Player Info
    embed.addFields({
        name: 'Identity',
        value: `**Level**: ${dbUser.level}\n` +
            `**Title**: ${dbUser.title || 'None'}\n` +
            `**Class**: ${dbUser.hunterClass || 'Fighter'}`,
        inline: true
    });

    // Resources
    embed.addFields({
        name: 'Resources',
        value: `**Gold**: ${dbUser.gold.toLocaleString()}\n` +
            `**Essence**: ${dbUser.essenceStones || 0}\n` +
            `**Reputation**: ${dbUser.reputation || 0}`,
        inline: true
    });

    // Stats Column (with Visual Representation)
    const createMiniBar = (val, max) => {
        const length = 5;
        const filled = Math.floor(Math.min(1, val / (max / 5)) * length);
        return '#'.repeat(filled) + '.'.repeat(length - filled);
    };

    embed.addFields({
        name: 'Attributes',
        value: `STR: ${dbUser.stats.strength} \`${createMiniBar(dbUser.stats.strength, ceiling)}\`\n` +
            `VIT: ${dbUser.stats.vitality} \`${createMiniBar(dbUser.stats.vitality, ceiling)}\`\n` +
            `AGI: ${dbUser.stats.agility} \`${createMiniBar(dbUser.stats.agility, ceiling)}\`\n` +
            `INT: ${dbUser.stats.intelligence} \`${createMiniBar(dbUser.stats.intelligence, ceiling)}\`\n` +
            `PER: ${dbUser.stats.perception} \`${createMiniBar(dbUser.stats.perception, ceiling)}\`\n` +
            `-----\n` +
            `Points: **${dbUser.attributePoints || 0}** AP\n` +
            `Total Stats: **${totalStats} / ${ceiling}** (${currentRank}-Rank Cap)`,
        inline: true
    });

    // Progress Bars
    embed.addFields({
        name: 'Progress',
        value: `**XP** (${dbUser.xp} / ${xpNeeded})\n${createProgressBar(dbUser.xp, xpNeeded, 12)}\n` +
            `**Stamina** (${staminaData.current} / ${staminaData.max})\n${createProgressBar2(staminaData.current, staminaData.max, 12, 'blue')}`,
        inline: false
    });

    // Active Hunter Section
    if (activeHunter) {
        // hunterStats = { base: { attack, ... }, total: { attack, ... } }
        const base = hunterStats?.base || activeHunter;
        const total = hunterStats?.total || activeHunter;

        const getBonus = (stat) => {
            const diff = (total[stat] || 0) - (base[stat] || 0);
            return diff > 0 ? ` (+${diff})` : '';
        };

        embed.addFields({
            name: `Active Hunter: ${activeHunter.name}`,
            value: `**Rarity**: ${activeHunter.rarity} | **Level**: ${activeHunter.level}\n` +
                `HP: **${total.maxHp}**${getBonus('maxHp')}\n` +
                `ATK: **${total.attack}**${getBonus('attack')}\n` +
                `DEF: **${total.defense}**${getBonus('defense')}\n` +
                `SPD: **${total.speed}**${getBonus('speed')}\n` +
                `*Resonance Bonus Stats: +10%*`,
            inline: false
        });
    }

    return embed;
};

module.exports = {
    createSystemEmbed,
    createBattleUpdateEmbed,
    createResultEmbed,
    createHunterEmbed,
    createStatusEmbed,
    createHeader
};


