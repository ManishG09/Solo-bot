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

    // Safely extract battle state with fallbacks
    const hunterHp = lastAction.hunterHp ?? hunter.maxHp;
    const monsterHp = lastAction.monsterHp ?? monster.maxHp;
    const hunterSP = lastAction.hunterSP ?? hunter.specialPower;
    const monsterSP = lastAction.monsterSP ?? monster.specialPower;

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

// ═══════════════════════════════════════════════════════════════
// TUTORIAL EMBEDS
// ═══════════════════════════════════════════════════════════════

/**
 * Step 1: The Summons - Hunter Association Notice
 */
const createSummonsEmbed = () => {
    return new EmbedBuilder()
        .setTitle('📨 HUNTER ASSOCIATION NOTICE 📨')
        .setDescription(`═══════════════════════════════════════

**Dear Applicant,**

You have been summoned to the Hunter Association for mandatory awakening evaluation.

Recent gate activity has increased worldwide. All individuals showing signs of mana awakening must report immediately for rank assessment.

**Location:** Hunter Association HQ
**Time:** NOW

*Failure to appear may result in penalties.*

— Hunter Association Bureau
═══════════════════════════════════════`)
        .setColor('#1a5fb4')
        .setFooter({ text: 'Your journey begins here...' })
        .setTimestamp();
};

/**
 * Step 1b: Decline Response
 */
const createDeclineEmbed = () => {
    return new EmbedBuilder()
        .setTitle('⚠️ Notice')
        .setDescription(`You cannot refuse the Hunter Association.

Awakened individuals are required by law to undergo evaluation.

**Please report immediately.**`)
        .setColor('#f5c211')
        .setFooter({ text: 'The Association is waiting...' });
};

/**
 * Step 2: Arrival at HQ
 */
const createHQArrivalEmbed = () => {
    return new EmbedBuilder()
        .setTitle('🏛️ Hunter Association HQ')
        .setDescription(`You arrive at the Hunter Association HQ.

The massive building towers above you, its glass facade reflecting the cloudy sky.

Inside, dozens of nervous applicants wait in the sterile lobby. Some look excited, others terrified.

A receptionist calls your name.

*"Next! Please proceed to Testing Room 3."*`)
        .setColor('#1a5fb4')
        .setThumbnail('https://i.imgur.com/8xLxNMu.png')
        .setFooter({ text: 'The evaluation is about to begin...' });
};

/**
 * Step 3: Awakening Test
 */
const createAwakeningTestEmbed = () => {
    return new EmbedBuilder()
        .setTitle('⚡ HUNTER RANK ASSESSMENT ⚡')
        .setDescription(`**EXAMINER:** *"Please place your hand on the measurement stone."*

You approach a large crystal sphere glowing with faint blue light.

As your palm touches the surface, energy surges through your body.

\`\`\`
⚡ MEASURING MANA CAPACITY... ⚡

[Scanning...]
[Analyzing combat potential...]
[Calculating rank...]

...

The crystal flares brightly!

⚡ ASSESSMENT COMPLETE! ⚡
\`\`\`

**EXAMINER:** *"Interesting... Let me check the readings..."*`)
        .setColor('#9141ac')
        .setFooter({ text: 'Your fate is being decided...' });
};

/**
 * Step 3b: Class Selection
 */
const createClassSelectEmbed = () => {
    return new EmbedBuilder()
        .setTitle('⚔️ COMBAT STYLE DETECTED')
        .setDescription(`**EXAMINER:** *"Your awakening shows affinity for multiple combat styles..."*

The measurement stone detected several potential paths for you. 

**Choose your combat specialization:**

🔮 **MAGE** - High magic damage, fragile
> *"Harness arcane power to obliterate enemies. Glass cannon playstyle."*

🗡️ **ASSASSIN** - Fast and deadly, low defense  
> *"Strike from the shadows with lethal precision. Speed is your ally."*

🛡️ **TANK** - High HP & DEF, slow
> *"An immovable fortress. You absorb damage so others don't have to."*

⚔️ **FIGHTER** - Balanced all-rounder
> *"Jack of all trades. Adaptable to any situation."*`)
        .setColor('#1c71d8')
        .setFooter({ text: 'This choice will affect your stats and playstyle.' });
};

/**
 * Step 4: License Reveal
 */
const createLicenseRevealEmbed = (username, rank, hunterClass, stars, starterHunter) => {
    const starterPack = CONSTANTS.TUTORIAL.STARTER_PACK;

    return new EmbedBuilder()
        .setTitle('📜 OFFICIAL HUNTER LICENSE')
        .setDescription(`\`\`\`
╔═══════════════════════════════════╗
║   HUNTER ASSOCIATION LICENSE      ║
╠═══════════════════════════════════╣
║                                   ║
║  ${username.padEnd(33)}║
║                                   ║
║  ┌─────────────────────────────┐ ║
║  │   RANK: ${rank}-RANK ${stars.padEnd(14)}│ ║
║  │   CLASS: ${hunterClass.padEnd(19)}│ ║
║  └─────────────────────────────┘ ║
║                                   ║
║  STATUS: ✅ APPROVED              ║
║                                   ║
╚═══════════════════════════════════╝
\`\`\``)
        .addFields(
            {
                name: '📊 Measured Stats',
                value: `├─ Mana Capacity: ${starterHunter.maxHp} MP (HP)\n├─ Physical Power: ${starterHunter.attack} ATK\n├─ Defensive Rating: ${starterHunter.defense} DEF\n└─ Combat Type: ${hunterClass}`,
                inline: true
            },
            {
                name: '🎁 Starter Pack Received',
                value: `- ${starterPack.GOLD} Gold (emergency fund)\n- ${starterPack.GATE_KEYS} Gate Keys (Entry permits)\n- ${starterPack.HEALING_POTIONS} Healing Potion`,
                inline: true
            }
        )
        .setColor('#26a269')
        .setFooter({ text: 'Report to the training grounds for your first supervised hunt.' });
};

/**
 * Examiner dialogue based on rank
 */
const createExaminerReactionEmbed = (rank, dialogue) => {
    const colors = {
        F: '#6c757d', E: '#95a5a6', D: '#3498db', C: '#2ecc71',
        B: '#f39c12', A: '#e74c3c', S: '#9b59b6'
    };

    const embed = new EmbedBuilder()
        .setTitle(`📋 ${dialogue.title}`)
        .setDescription(`**EXAMINER:** ${dialogue.reaction}`)
        .setColor(colors[rank] || '#ffffff');

    // S-Rank Easter Egg
    if (rank === 'S') {
        embed.addFields({
            name: '👀 *Whispers fill the room*',
            value: '*Other applicants turn to stare*\n*"Did they say... S-rank?!"*\n*"That\'s impossible..."*'
        });
    }

    return embed;
};

/**
 * Step 5: Training Battle Prep
 */
const createTrainingPrepEmbed = (hunter, enemy) => {
    return new EmbedBuilder()
        .setTitle('⚔️ HUNTER ASSOCIATION TRAINING')
        .setDescription(`**INSTRUCTOR:** *"Before you can hunt independently, you must complete a supervised trial.*

*We've contained a low-level monster in the training arena.*

*Defeat it to complete your evaluation."*

A gate opens in the training room. A weak Goblin Warrior stumbles out.`)
        .addFields(
            {
                name: `${hunter.emoji || '👤'} YOU`,
                value: `❤️ HP: ${hunter.maxHp}\n⚔️ ATK: ${hunter.attack}\n🛡️ DEF: ${hunter.defense}`,
                inline: true
            },
            {
                name: 'VS',
                value: '⚡',
                inline: true
            },
            {
                name: `${enemy.emoji} ${enemy.name}`,
                value: `❤️ HP: ${enemy.hp}\n⚔️ ATK: ${enemy.attack}\n🛡️ DEF: ${enemy.defense}`,
                inline: true
            }
        )
        .setColor('#e5a50a')
        .setFooter({ text: 'INSTRUCTOR: "Begin when ready."' });
};

/**
 * Training Battle Victory
 */
const createTrainingVictoryEmbed = (rewards) => {
    return new EmbedBuilder()
        .setTitle('💥 VICTORY! 💥')
        .setDescription(`Goblin Warrior defeated!

**INSTRUCTOR:** *"Well done. You have the basics.*

*Your Hunter License is now active.*

*You can accept gate-clearing missions from the Association's job board.*

*However, you need to rest before your next hunt. Standard protocol."*`)
        .addFields(
            { name: '💰 Gold Earned', value: `+${rewards.gold}g`, inline: true },
            { name: '✨ XP Gained', value: `+${rewards.xp} XP`, inline: true },
            { name: '🔑 Keys', value: `+${rewards.keys}`, inline: true }
        )
        .setColor('#26a269')
        .setFooter({ text: 'INSTRUCTOR: "While you wait, explore the gates available..."' });
};

/**
 * Step 7: System Awakening
 */
const createSystemAwakeningEmbed = () => {
    return new EmbedBuilder()
        .setTitle('⚡ SYSTEM ACTIVATION DETECTED ⚡')
        .setDescription(`You defeat another monster. As its body falls, something strange happens...

The air around you shimmers. A voice echoes in your mind—

\`\`\`
[SYSTEM ACTIVATION DETECTED]

What...?

Your vision blurs. Strange text appears
in front of you, like a video game interface:

        ⚡
      ⚡ ⚡ ⚡
    ⚡   👤   ⚡
      ⚡ ⚡ ⚡
        ⚡

  ⚡ SYSTEM INITIALIZING... ⚡

[Analyzing user...]
[Granting permissions...]
[Unlocking hidden abilities...]

  ⚡ SYSTEM ONLINE ⚡
\`\`\`

**NEW ABILITY UNLOCKED:** 👤 **ARISE**

You can now extract shadows from defeated enemies and command them!

*This power... it's not normal. The Hunter Association doesn't know about this.*

*Whatever this "System" is, it seems to have chosen you specifically...*`)
        .setColor('#9141ac')
        .setFooter({ text: 'Your true potential awakens...' });
};

/**
 * System Explanation
 */
const createSystemExplanationEmbed = () => {
    return new EmbedBuilder()
        .setTitle('❓ What is the System?')
        .setDescription(`**SYSTEM MESSAGE:**

You have been selected as a candidate for an unknown power.

This ability is not part of standard Hunter awakening.

The Association's measurement stones did not detect this potential.

*Your true rank may be... undefined.*`)
        .setColor('#613583')
        .setFooter({ text: 'Accept this power to continue...' });
};

/**
 * Step 8: Arise Attempt
 */
const createArisePromptEmbed = (enemy) => {
    return new EmbedBuilder()
        .setTitle('⚡ ARISE AVAILABLE ⚡')
        .setDescription(`The fallen ${enemy.name} begins to dissolve into dark particles.

You instinctively reach out your hand—

**SYSTEM PROMPT:**
*"Command the shadows. Make them yours."*

**Success Rate:** 50%`)
        .setColor('#613583')
        .setFooter({ text: 'Will you claim this shadow?' });
};

/**
 * Arise Success
 */
const createAriseSuccessEmbed = (shadow) => {
    return new EmbedBuilder()
        .setTitle('⚡ ARISE! ⚡')
        .setDescription(`Your hand glows with dark energy.
The particles swirl around your command.

\`\`\`
    ⚡ ARISE! ⚡

      👤
     /|\\   ← Shadow rises
     / \\

  Dark energy swirls...
  The fallen obeys...

  ✨ SUCCESS! ✨
\`\`\`

**${shadow.name}** has joined your army!`)
        .addFields(
            { name: 'Stats', value: `├─ HP: ${shadow.hp} (70% of original)\n├─ ATK: ${shadow.attack}\n└─ DEF: ${shadow.defense}`, inline: true },
            { name: 'Rarity', value: shadow.rarity, inline: true }
        )
        .setColor('#26a269')
        .setFooter({ text: 'This power... the Association would classify this as S-rank or higher.' });
};

/**
 * Arise Failure
 */
const createAriseFailureEmbed = () => {
    return new EmbedBuilder()
        .setTitle('⚡ ARISE! ⚡')
        .setDescription(`Your hand glows with dark energy...

But the particles scatter.
The resurrection failed.

**[ARISE FAILED]**

The System remains silent.
Not every resurrection succeeds.

*You'll have more chances.*`)
        .setColor('#c01c28')
        .setFooter({ text: 'Continue your journey...' });
};

/**
 * Step 9: Tutorial Complete
 */
const createTutorialCompleteEmbed = (dbUser, hunter, shadowCount) => {
    const starCount = CONSTANTS.ASSOCIATION.RANK_STARS[dbUser.associationRank] ?? 0;
    const stars = '*'.repeat(starCount);

    return new EmbedBuilder()
        .setTitle('🎉 TRAINING COMPLETE! 🎉')
        .setDescription(`You've learned the truth:

✅ You're a registered ${dbUser.associationRank}-Rank Hunter
✅ But you possess a hidden System
✅ You can arise shadows (secret power)
✅ Your true potential is unknown

The Hunter Association sees you as an average ${dbUser.associationRank}-rank.

*But you know better.*

With the System's help, you could become something far greater...`)
        .addFields(
            {
                name: '📊 Current Status',
                value: `🏛️ Association Rank: ${dbUser.associationRank}-Rank ${stars}\n⚡ Level: ${dbUser.level}\n👤 Shadow Army: ${shadowCount} shadow(s)`,
                inline: true
            },
            {
                name: '💰 Resources',
                value: `├─ ${dbUser.gold} Gold\n├─ ${dbUser.gateKeys} Gate Keys\n└─ Level ${hunter.level} Hunter`,
                inline: true
            },
            {
                name: '📋 What To Do Next',
                value: '1️⃣ Clear more gates (build your army)\n2️⃣ Keep the System a secret\n3️⃣ Level up to unlock more features\n4️⃣ Check the leaderboards!'
            },
            {
                name: '⌨️ Commands To Try',
                value: '`/hunt` - Battle monsters\n`/gate` - Enter dungeons\n`/profile` - View your stats\n`/hunters` - View your collection\n`/shop` - Buy items & hunters\n`/help` - Full command list'
            }
        )
        .setColor('#1c71d8')
        .setFooter({ text: 'The Association ranks you as ' + dbUser.associationRank + '. The System has no limits.' });
};

/**
 * Tutorial Skip Confirmation
 */
const createSkipConfirmEmbed = () => {
    return new EmbedBuilder()
        .setTitle('⏭️ Skip Tutorial?')
        .setDescription(`**You'll miss:**
• Story introduction
• Combat tutorial
• Arise system explanation

**But you'll still receive:**
• Starter pack (200g + 5 keys)
• Random hunter assignment
• Immediate access to all features

*Recommended for experienced players only.*`)
        .setColor('#f5c211')
        .setFooter({ text: 'This cannot be undone.' });
};

const createShadowPullEmbed = (shadow, fragmentsRemaining) => {
    return new EmbedBuilder()
        .setTitle('🌑 Shadow Pull')
        .setDescription(`You obtained **${shadow.name}** (${shadow.rarity})`)
        .addFields({ name: 'Fragments Left', value: `${fragmentsRemaining}`, inline: true })
        .setColor('#613583');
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
    createHuntersListEmbed,
    // Tutorial Embeds
    createSummonsEmbed,
    createDeclineEmbed,
    createHQArrivalEmbed,
    createAwakeningTestEmbed,
    createClassSelectEmbed,
    createLicenseRevealEmbed,
    createExaminerReactionEmbed,
    createTrainingPrepEmbed,
    createTrainingVictoryEmbed,
    createSystemAwakeningEmbed,
    createSystemExplanationEmbed,
    createArisePromptEmbed,
    createAriseSuccessEmbed,
    createAriseFailureEmbed,
    createTutorialCompleteEmbed,
    createSkipConfirmEmbed,
    createShadowPullEmbed
};


