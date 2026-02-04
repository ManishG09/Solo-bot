const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, ComponentType } = require('discord.js');
const SystemUI = require('../services/systemUI');
const statCalculator = require('../utils/statCalculator');
const CONSTANTS = require('../utils/constants');
const { rollShadowFromPack } = require('../services/shadowPackService');

const SHADOW_BASE_ATTRS = {
    Common: { str: 10, vit: 10, agi: 10, int: 10, per: 10 },
    Rare: { str: 12, vit: 12, agi: 12, int: 12, per: 12 },
    Epic: { str: 14, vit: 14, agi: 14, int: 14, per: 14 },
    Legendary: { str: 16, vit: 16, agi: 16, int: 16, per: 16 }
};

// --- Helper: Calculate Shadow CP ---
const getShadowCP = (s) => Math.floor(s.str + s.vit + s.agi + s.int + s.per);

// --- Helper: Render Main Dashboard ---
const renderMainDashboard = (dbUser) => {
    const maxSlots = dbUser.level >= 30 ? 3 : dbUser.level >= 20 ? 2 : dbUser.level >= 10 ? 1 : 0;

    // Safety check for locked feature
    if (maxSlots === 0) return null;

    const currentSquadIds = (dbUser.shadowSquad || []).map(id => id.toString());
    const currentSquad = (dbUser.shadows || []).filter(s => currentSquadIds.includes(s._id.toString()));

    const embed = new EmbedBuilder()
        .setColor('#9D00FF')
        .setTitle('🛡️ Shadow Squad Command')
        .setDescription(`Manage your active shadow soldiers.\nSquad members fight alongside you and provide **Resonance Buffs**.`);

    // 1. Slots Display
    const membersText = [];
    for (let i = 0; i < maxSlots; i++) {
        if (i < currentSquad.length) {
            const s = currentSquad[i];
            const cp = getShadowCP(s);
            membersText.push(`\`Slot ${i + 1}\` 👻 **${s.name}** (Lv.${s.level})\n└ Combat Power: **${cp}** | Rarity: ${s.rarity}`);
        } else {
            membersText.push(`\`Slot ${i + 1}\` ⛓️ *Empty Slot*`);
        }
    }

    embed.addFields({ name: '👥 Active Squad', value: membersText.join('\n\n'), inline: false });

    // 2. Resonance Display (Using Centralized Calculator)
    // Active Hunter receives 5% of total squad stats, then those stats boost ATK/HP
    const resAttr = statCalculator.calculateShadowResonance(currentSquad);

    // Calculate effective bonus to Combat Stats derived from these attributes
    // Formulas match statCalculator.FORMULAS
    const bonusAtk = Math.ceil((resAttr.str * 2.0) + (resAttr.agi * 0.8) + (resAttr.int * 0.5));
    const bonusHp = Math.ceil((resAttr.vit * 6.0) + (resAttr.str * 1.5));

    embed.addFields({
        name: '✨ Active Resonance (Buffs You)',
        value: `⚔️ Bonus ATK: **+${bonusAtk}**\n❤️ Bonus HP: **+${bonusHp}**\n*Boosts derived from 5% of Squad Attributes*`,
        inline: false
    });

    // 3. Controls
    const row = new ActionRowBuilder();

    // Add Button (Enable if slots available and have shadows to add)
    const availableShadows = (dbUser.shadows || []).filter(s => !currentSquadIds.includes(s._id.toString()));
    const canAdd = currentSquad.length < maxSlots && availableShadows.length > 0;

    row.addComponents(
        new ButtonBuilder().setCustomId('squad_menu_add').setLabel('➕ Add Member').setStyle(ButtonStyle.Success).setDisabled(!canAdd)
    );

    // Remove Button (Enable if squad has members)
    const canRemove = currentSquad.length > 0;
    row.addComponents(
        new ButtonBuilder().setCustomId('squad_menu_remove').setLabel('➖ Remove Member').setStyle(ButtonStyle.Secondary).setDisabled(!canRemove)
    );

    // Clear Button
    row.addComponents(
        new ButtonBuilder().setCustomId('squad_menu_clear').setLabel('🗑️ Clear Squad').setStyle(ButtonStyle.Danger).setDisabled(!canRemove)
    );

    return { embeds: [embed], components: [row] };
};

// --- Helper: Render Selection Menu (Add/Remove) ---
const renderSelectMenu = (dbUser, mode) => {
    const currentSquadIds = (dbUser.shadowSquad || []).map(id => id.toString());
    let candidates = [];
    let placeholder = '';

    if (mode === 'ADD') {
        candidates = (dbUser.shadows || []).filter(s => !currentSquadIds.includes(s._id.toString()));
        placeholder = 'Select a shadow to ADD';
    } else {
        candidates = (dbUser.shadows || []).filter(s => currentSquadIds.includes(s._id.toString()));
        placeholder = 'Select a shadow to REMOVE';
    }

    // Sort by CP Descending
    candidates.sort((a, b) => getShadowCP(b) - getShadowCP(a));

    const options = candidates.slice(0, 25).map(s => ({
        label: `${s.name} (Lv.${s.level})`,
        description: `${s.rarity} | CP: ${getShadowCP(s)} | Str:${s.str} Int:${s.int}`,
        value: s._id.toString(),
        emoji: '👻'
    }));

    const embed = new EmbedBuilder()
        .setColor('#9D00FF')
        .setTitle(mode === 'ADD' ? '🛡️ Add to Squad' : '🛡️ Remove from Squad')
        .setDescription(`Select a shadow from the list below to ${mode === 'ADD' ? 'add to' : 'remove from'} your active squad.`);

    const menuRow = new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
            .setCustomId(mode === 'ADD' ? 'select_squad_add' : 'select_squad_remove')
            .setPlaceholder(placeholder)
            .addOptions(options)
    );

    const backRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('squad_menu_back').setLabel('🔙 Back to Dashboard').setStyle(ButtonStyle.Secondary)
    );

    return { embeds: [embed], components: [menuRow, backRow] };
};

// --- Handler Functions ---
async function handleList(ctx) {
    const { dbUser, reply } = ctx;
    const shadows = dbUser.shadows || [];

    if (shadows.length === 0) {
        return reply({
            embeds: [SystemUI.createSystemEmbed('👻 Shadow Army', 'Your shadow army is currently empty. Defeat bosses and use `/arise`!', 'SHADOW_PURPLE')],
            ephemeral: true
        });
    }

    const embed = new EmbedBuilder()
        .setColor('#9D00FF')
        .setTitle('👻 Shadow Army')
        .setDescription(
            `Total Soldiers: **${shadows.length}**\n\n` +
            shadows.map((s, i) => {
                const isSquad = (dbUser.shadowSquad || []).map(id => id.toString()).includes(s._id.toString());
                const tag = isSquad ? ' 🛡️ **[SQUAD]**' : '';
                return `**#${i + 1}** | **${s.name}** (Lv.${s.level})${tag}\n` +
                    `   💪 S:${s.str} V:${s.vit} A:${s.agi} I:${s.int} P:${s.per}`;
            }).join('\n\n')
        )
        .setFooter({ text: 'Use /shadow squad to manage your active squad.' });

    await reply({ embeds: [embed] });
}

async function handleSquad(ctx) {
    const { dbUser, reply, userId } = ctx;

    // Check Unlock
    const maxSlots = dbUser.level >= 30 ? 3 : dbUser.level >= 20 ? 2 : dbUser.level >= 10 ? 1 : 0;
    if (maxSlots === 0) {
        return reply({
            embeds: [SystemUI.createSystemEmbed('🔒 Squad Locked', 'Unlock Shadow Squad at **Level 10**.', 'WARNING_RED')],
            ephemeral: true
        });
    }

    // Initial Render
    const dashboard = renderMainDashboard(dbUser);
    const message = await reply({ embeds: dashboard.embeds, components: dashboard.components });

    const collector = message.createMessageComponentCollector({
        filter: i => i.user.id === userId,
        time: 120000 // 2 minutes
    });

    collector.on('collect', async i => {
        const id = i.customId;

        // 1. Navigation: Add Menu
        if (id === 'squad_menu_add') {
            const menu = renderSelectMenu(dbUser, 'ADD');
            await i.update(menu);
        }
        // 2. Navigation: Remove Menu
        else if (id === 'squad_menu_remove') {
            const menu = renderSelectMenu(dbUser, 'REMOVE');
            await i.update(menu);
        }
        // 3. Action: Clear Squad
        else if (id === 'squad_menu_clear') {
            dbUser.shadowSquad = [];
            await dbUser.save();
            await i.update(renderMainDashboard(dbUser));
        }
        // 4. Navigation: Back
        else if (id === 'squad_menu_back') {
            await i.update(renderMainDashboard(dbUser));
        }
        // 5. Action: Select Add
        else if (id === 'select_squad_add') {
            const shadowId = i.values[0];
            dbUser.shadowSquad.push(shadowId);
            await dbUser.save();
            // Return to Dash
            await i.update(renderMainDashboard(dbUser));
        }
        // 6. Action: Select Remove
        else if (id === 'select_squad_remove') {
            const shadowId = i.values[0];
            dbUser.shadowSquad = dbUser.shadowSquad.filter(sid => sid.toString() !== shadowId);
            await dbUser.save();
            // Return to Dash
            await i.update(renderMainDashboard(dbUser));
        }
    });
}

async function handlePull(ctx) {
    const { dbUser, reply } = ctx;

    const cost = CONSTANTS.SHADOW_PACK_COST;
    const currentFragments = dbUser.shadowFragments || 0;

    if (currentFragments < cost) {
        return reply({
            embeds: [SystemUI.createSystemEmbed(
                'Not Enough Fragments',
                `You need **${cost}** Shadow Fragments to pull.\nYou have **${currentFragments}**.`,
                'WARNING_RED'
            )],
            ephemeral: true
        });
    }

    const pulled = rollShadowFromPack();
    const base = SHADOW_BASE_ATTRS[pulled.rarity] || SHADOW_BASE_ATTRS.Common;

    const shadow = {
        shadowId: Date.now(),
        name: pulled.name,
        rarity: pulled.rarity,
        level: 1,
        str: base.str,
        vit: base.vit,
        agi: base.agi,
        int: base.int,
        per: base.per,
        acquiredAt: new Date()
    };

    const stats = statCalculator.calculateCombatStats(shadow, {
        rarity: shadow.rarity,
        ascension: 0,
        entityType: 'SHADOW_SOLO',
        applyInternalScale: false
    });

    shadow.maxHp = stats.maxHp;
    shadow.attack = stats.attack;
    shadow.defense = stats.defense;
    shadow.speed = stats.speed;

    dbUser.shadowFragments = currentFragments - cost;
    dbUser.shadows = dbUser.shadows || [];
    dbUser.shadows.push(shadow);
    await dbUser.save();

    const embed = new EmbedBuilder()
        .setColor('#613583')
        .setTitle('🌑 Shadow Pull')
        .setDescription(`You obtained **${shadow.name}** (${shadow.rarity})`)
        .addFields(
            { name: 'Fragments Left', value: `${dbUser.shadowFragments}`, inline: true },
            { name: 'Level', value: `${shadow.level}`, inline: true }
        );

    return reply({ embeds: [embed] });
}

module.exports = {
    name: 'shadow',
    description: 'Manage your shadow army and squad',
    slashData: new SlashCommandBuilder()
        .setName('shadow')
        .setDescription('Manage your shadow army and squad')
        .addSubcommand(sub => sub.setName('list').setDescription('View all your shadows'))
        .addSubcommand(sub => sub.setName('squad').setDescription('View and manage your active shadow squad'))
        .addSubcommand(sub => sub.setName('pull').setDescription('Use shadow fragments to pull a shadow pack')),

    async execute(ctx) {
        const { input } = ctx;
        const subcommand = input.options.getSubcommand();

        if (subcommand === 'list') return handleList(ctx);
        if (subcommand === 'squad') return handleSquad(ctx);
        if (subcommand === 'pull') return handlePull(ctx);
    }
};
