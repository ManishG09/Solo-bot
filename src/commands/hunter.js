const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, ComponentType, MessageFlags } = require('discord.js');
const SystemUI = require('../services/systemUI');
const User = require('../models/User');
const { getItemAttributeBonuses, equipItem, unequipItem } = require('../services/itemService');
const CONSTANTS = require('../utils/constants');

module.exports = {
    name: 'hunter',
    description: 'Manage your hunters and equipment',
    slashData: new SlashCommandBuilder()
        .setName('hunter')
        .setDescription('Manage your hunters and equipment')
        .addSubcommand(sub =>
            sub.setName('view')
                .setDescription('View detailed stats and equipment for a hunter')
                .addIntegerOption(opt => opt.setName('id').setDescription('Hunter instance ID (from /inv)').setRequired(false)))
        .addSubcommand(sub =>
            sub.setName('fav')
                .setDescription('Toggle favorite on a hunter (favorite hunters cannot be burned)')
                .addIntegerOption(opt => opt.setName('id').setDescription('Hunter instance ID (from /inv)').setRequired(true))),

    async execute(ctx) {
        const { userId, dbUser, input, reply, isInteraction, args } = ctx;

        const resolveHunter = (rawId) => {
            if (!rawId) return null;
            const instanceId = parseInt(rawId);
            if (Number.isNaN(instanceId)) return null;

            // Check if input acts like a sequential index (e.g., 1, 2, 3)
            // Assuming instance IDs are large timestamps, so < 100000 is safe for index
            if (instanceId < 100000) {
                // Sort hunters exactly like /inv to match indices
                const rarityOrder = { SSR: 0, Epic: 1, Rare: 2, Common: 3 };
                const sortedHunters = [...dbUser.hunters].sort((a, b) => {
                    // 1. Level (Highest first)
                    if ((b.level || 1) !== (a.level || 1)) return (b.level || 1) - (a.level || 1);

                    // 2. Rarity (SSR first)
                    const rA = rarityOrder[a.rarity] !== undefined ? rarityOrder[a.rarity] : 4;
                    const rB = rarityOrder[b.rarity] !== undefined ? rarityOrder[b.rarity] : 4;
                    if (rA !== rB) return rA - rB;

                    // 3. Name
                    const nameCompare = a.name.localeCompare(b.name);
                    if (nameCompare !== 0) return nameCompare;

                    return (a.instanceId || 0) - (b.instanceId || 0);
                });

                if (instanceId > 0 && instanceId <= sortedHunters.length) {
                    return sortedHunters[instanceId - 1];
                }
                return null;
            }

            return dbUser.hunters.find(h => h.instanceId === instanceId || h.hunterId === instanceId) || null;
        };

        // Determine subcommand
        let subcommand = 'view';
        if (isInteraction) {
            subcommand = input.options.getSubcommand();
        } else if (args && args.length > 0) {
            if (args[0] === 'view') subcommand = 'view';
            if (args[0] === 'fav' || args[0] === 'favorite') subcommand = 'fav';
            // potentially handle other subcommands here
        }

        if (subcommand === 'view') {
            let instanceId;
            if (isInteraction) {
                instanceId = input.options.getInteger('id');
            } else {
                // Prefix: !hunter view 123
                if (args.length > 1 && !isNaN(args[1])) {
                    instanceId = parseInt(args[1]);
                }
            }
            // Default to active hunter if no ID provided
            instanceId = instanceId || dbUser.activeHunterId;

            const hunter = resolveHunter(instanceId);

            if (!hunter) {
                // Helpful error with list of available IDs
                const available = dbUser.hunters.slice(0, 5).map(h => `\`${h.instanceId}\` (${h.name})`).join(', ');
                return reply({
                    content: `Hunter with ID **${instanceId}** not found.\n\nAvailable IDs: ${available}${dbUser.hunters.length > 5 ? '...' : ''}\nUse \`/inv\` to see all IDs.`,
                    ephemeral: true
                });
            }

            const itemBonuses = getItemAttributeBonuses(dbUser, hunter.instanceId);
            const embed = SystemUI.createHunterEmbed(dbUser, hunter, itemBonuses, {
                thumbnailUrl: ctx.user?.displayAvatarURL?.() || null,
                imageUrl: hunter.imageUrl || null
            });

            const row = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder().setCustomId(`equip_weapon_${hunter.instanceId}`).setLabel('WEAPON').setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder().setCustomId(`equip_armor_${hunter.instanceId}`).setLabel('ARMOR').setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder().setCustomId(`equip_accessory_${hunter.instanceId}`).setLabel('ACCESSORY').setStyle(ButtonStyle.Secondary)
                );

            if ((hunter.level || 1) >= 10) {
                row.addComponents(
                    new ButtonBuilder().setCustomId(`retrain_skill_${hunter.instanceId}`).setLabel('RETRAIN SKILL (500G)').setStyle(ButtonStyle.Success)
                );
            }

            const response = await reply({ embeds: [embed], components: [row] });

            const collector = response.createMessageComponentCollector({
                componentType: ComponentType.Button,
                time: 60000
            });

            collector.on('collect', async i => {
                if (i.user.id !== userId) return i.reply({ content: 'Not your hunter!', ephemeral: true });

                const [action, slot, hId] = i.customId.split('_');

                // --- RETRAIN SKILL HANDLER ---
                if (action === 'retrain') {
                    if (dbUser.gold < 500) {
                        return i.reply({ content: `You need **500 Gold** to retrain a skill.`, ephemeral: true });
                    }

                    // Find hunter again to be safe
                    const targetHunter = dbUser.hunters.find(h => h.instanceId === parseInt(hId));
                    if (!targetHunter) return i.reply({ content: 'Hunter not found.', ephemeral: true });

                    // Deduct Gold
                    dbUser.gold -= 500;

                    // Retrain Logic
                    targetHunter.signatureSkill = {}; // Clear old

                    // Dynamically require to avoid top-level circular dep if any
                    const SkillService = require('../services/skillService');
                    const newSkill = SkillService.assignSkillToHunter(targetHunter);

                    await dbUser.save();

                    // Update UI
                    const updatedBonuses = getItemAttributeBonuses(dbUser, targetHunter.instanceId);
                    const updatedEmbed = SystemUI.createHunterEmbed(dbUser, targetHunter, updatedBonuses, {
                        thumbnailUrl: ctx.user?.displayAvatarURL?.() || null,
                        imageUrl: targetHunter.imageUrl || null
                    });
                    await response.edit({ embeds: [updatedEmbed] });

                    return i.reply({
                        content: `Retraining complete.\nConsumed **500 Gold**.\nNew Skill: **${newSkill ? newSkill.name : 'None'}**.`,
                        ephemeral: true
                    });
                }

                const type = slot.charAt(0).toUpperCase() + slot.slice(1); // 'weapon' -> 'Weapon'

                // ... (Existing Equip Logic) ...
                // Get eligible items from inventory
                const eligibleItems = dbUser.inventory.filter(item =>
                    item.type === type &&
                    !item.isEquipped &&
                    dbUser.level >= CONSTANTS.ITEMS.LEVEL_REQUIREMENTS[item.rarity.toUpperCase()]
                );

                if (eligibleItems.length === 0) {
                    return i.reply({ content: `No unequipped ${type}s found in your inventory with level requirements met.`, ephemeral: true });
                }

                const menu = new StringSelectMenuBuilder()
                    .setCustomId(`select_${slot}_${hId}`)
                    .setPlaceholder(`Select a ${type} to equip`)
                    .addOptions(eligibleItems.slice(0, 25).map(item => ({
                        label: item.name,
                        description: `${item.rarity} | Stats: ${Object.entries(item.stats).filter(([_, v]) => v > 0).map(([k, v]) => `${k.slice(0, 3).toUpperCase()}: +${v}`).join(', ')}`,
                        value: item.itemId
                    })));

                const menuRow = new ActionRowBuilder().addComponents(menu);
                const menuResponse = await i.reply({ content: `Select a ${type} for **${hunter.name}**:`, components: [menuRow], ephemeral: true });

                const menuCollector = menuResponse.createMessageComponentCollector({
                    componentType: ComponentType.StringSelect,
                    time: 30000
                });

                menuCollector.on('collect', async mi => {
                    const selectedItemId = mi.values[0];
                    const equipResult = await equipItem(dbUser, selectedItemId, parseInt(hId));

                    if (equipResult.success) {
                        await dbUser.save();

                        // Update the original view
                        const updatedBonuses = getItemAttributeBonuses(dbUser, hunter.instanceId);
                        const updatedEmbed = SystemUI.createHunterEmbed(dbUser, hunter, updatedBonuses, {
                            thumbnailUrl: ctx.user?.displayAvatarURL?.() || null,
                            imageUrl: hunter.imageUrl || null
                        });
                        await response.edit({ embeds: [updatedEmbed] });

                        return mi.reply({ content: `Successfully equipped.`, ephemeral: true });
                    } else {
                        return mi.reply({ content: `Error: ${equipResult.message}`, ephemeral: true });
                    }
                });
            });

            return;
        }

        if (subcommand === 'fav') {
            const rawId = isInteraction ? input.options.getInteger('id') : args[1];
            const hunter = resolveHunter(rawId);

            if (!hunter) {
                const available = dbUser.hunters.slice(0, 5).map(h => `\`${h.instanceId}\` (${h.name})`).join(', ');
                return reply({
                    content: `Hunter with ID **${rawId}** not found.\n\nAvailable IDs: ${available}${dbUser.hunters.length > 5 ? '...' : ''}\nUse \`/inv\` to see all IDs.`,
                    ephemeral: true
                });
            }

            hunter.isLocked = !hunter.isLocked;
            await dbUser.save();

            return reply({
                content: `${hunter.isLocked ? 'Favorited' : 'Unfavorited'} **${hunter.name}**.\nFavorite hunters cannot be burned.`,
                ephemeral: true
            });
        }
    }
};
