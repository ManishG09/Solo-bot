const { SlashCommandBuilder } = require('discord.js');
const SystemUI = require('../services/systemUI');

module.exports = {
    name: 'equip',
    description: 'Equip or unequip items to your hunter',
    slashData: new SlashCommandBuilder()
        .setName('equip')
        .setDescription('Equip or unequip items')
        .addStringOption(option =>
            option.setName('action')
                .setDescription('Action to perform')
                .setRequired(true)
                .addChoices(
                    { name: 'Equip Item', value: 'equip' },
                    { name: 'Unequip Item', value: 'unequip' }
                ))
        .addStringOption(option =>
            option.setName('item')
                .setDescription('Item ID or slot name (Weapon/Armor/Accessory)')
                .setRequired(true)),

    async execute(ctx) {
        const { dbUser, reply, input } = ctx;

        const action = input.options.getString('action');
        const itemInput = input.options.getString('item');

        // Get active hunter
        const activeHunter = dbUser.hunters.find(h => h.instanceId === dbUser.activeHunterId) || dbUser.hunters[0];
        if (!activeHunter) {
            return reply({
                embeds: [SystemUI.createSystemEmbed('⚠️ No Hunter', 'No active hunter found. Use `/select` to choose one.', 'WARNING_RED')],
                ephemeral: true
            });
        }

        if (action === 'equip') {
            // Find item in inventory by itemId
            const item = dbUser.inventory.find(i => i.itemId === itemInput && !i.isEquipped);

            if (!item) {
                return reply({
                    embeds: [SystemUI.createSystemEmbed('❌ Not Found', `Item "${itemInput}" not found in your inventory or already equipped.`, 'WARNING_RED')],
                    ephemeral: true
                });
            }

            // Check if slot is occupied
            const slot = item.type.toLowerCase(); // weapon, armor, accessory
            if (activeHunter.equipment && activeHunter.equipment[slot]) {
                // Unequip old item first
                const oldItem = dbUser.inventory.find(i => i.itemId === activeHunter.equipment[slot]);
                if (oldItem) {
                    oldItem.isEquipped = false;
                    oldItem.equippedTo = null;
                }
            }

            // Equip new item
            if (!activeHunter.equipment) activeHunter.equipment = {};
            activeHunter.equipment[slot] = item.itemId;
            item.isEquipped = true;
            item.equippedTo = activeHunter.instanceId;

            await dbUser.save();

            // Show stats
            const statsText = Object.entries(item.stats)
                .filter(([_, value]) => value > 0)
                .map(([stat, value]) => `+${value} ${stat.toUpperCase()}`)
                .join(', ');

            const embed = SystemUI.createSystemEmbed(
                '✅ Equipment Changed',
                `**${activeHunter.name}** equipped **${item.name}**\n\n` +
                `**Type:** ${item.type}\n` +
                `**Rarity:** ${item.rarity}\n` +
                `**Stats:** ${statsText}`,
                'SUCCESS_GREEN'
            );

            return reply({ embeds: [embed] });

        } else if (action === 'unequip') {
            // Unequip by slot name
            const slot = itemInput.toLowerCase();
            if (!['weapon', 'armor', 'accessory'].includes(slot)) {
                return reply({
                    embeds: [SystemUI.createSystemEmbed('❌ Invalid Slot', 'Slot must be: Weapon, Armor, or Accessory', 'WARNING_RED')],
                    ephemeral: true
                });
            }

            if (!activeHunter.equipment || !activeHunter.equipment[slot]) {
                return reply({
                    embeds: [SystemUI.createSystemEmbed('❌ Nothing Equipped', `No item equipped in ${slot} slot.`, 'WARNING_RED')],
                    ephemeral: true
                });
            }

            const itemId = activeHunter.equipment[slot];
            const item = dbUser.inventory.find(i => i.itemId === itemId);

            activeHunter.equipment[slot] = null;
            if (item) {
                item.isEquipped = false;
                item.equippedTo = null;
            }

            await dbUser.save();

            const embed = SystemUI.createSystemEmbed(
                '✅ Unequipped',
                `**${activeHunter.name}** unequipped ${item ? item.name : 'item'} from ${slot} slot.`,
                'SYSTEM_BLUE'
            );

            return reply({ embeds: [embed] });
        }
    }
};
