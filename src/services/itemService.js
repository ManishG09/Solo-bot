const crypto = require('crypto');
const CONSTANTS = require('../utils/constants');

/**
 * Item Service (v1.4 Foundation)
 * Handles procedural item generation, storage, and equipment logic.
 */

const ITEM_NAMES = {
    Weapon: {
        Common: ['Dull Dagger', 'Wooden Staff', 'Rusty Sword', 'Blunt Axe'],
        Rare: ['Steel Blade', 'Oak Longbow', 'Silver Mace', 'Iron Spear'],
        SR: ['Knight\'s Greatsword', 'Assassin\'s Kukri', 'Mage\'s Quartz Staff', 'Executioner\'s Axe'],
        SSR: ['Demon King\'s Dagger', 'Sun God\'s Blade', 'Dragon Bone Staff', 'Shadow Monarch\'s Sword']
    },
    Armor: {
        Common: ['Tattered Tunic', 'Cloth Wraps', 'Rough Leather Vest', 'Old Cloak'],
        Rare: ['Iron Mail', 'Reinforced Leather', 'Steel Breastplate', 'Woven Tunic'],
        SR: ['Paladin\'s Plate', 'Nightshade Garb', 'Elite Guard Armor', 'Arcane Robes'],
        SSR: ['Eternal Fortress Plate', 'Void Assassin Guard', 'Phoenix Wing Mail', 'Shadow General Armor']
    },
    Accessory: {
        Common: ['Copper Ring', 'String Amulet', 'Stone Earring', 'Rusty Bracelet'],
        Rare: ['Silver Band', 'Jade Pendant', 'Leather Belt', 'Polished Earring'],
        SR: ['Hero\'s Medallion', 'Focus Crystal', 'Noble\'s Signet', 'Guardian Charm'],
        SSR: ['Fragment of the Abyss', 'King\'s Crown', 'Celestial Jewel', 'Monarch\'s Ring']
    }
};

/**
 * Generates a procedural item based on rarity and type.
 * @param {string} rarity - Common, Rare, SR, SSR
 * @param {string} type - Weapon, Armor, Accessory
 * @returns {Object} - The generated item object
 */
const generateItem = (rarity, type) => {
    const budget = CONSTANTS.ITEMS.STAT_BUDGETS[rarity.toUpperCase()];
    const namePool = ITEM_NAMES[type][rarity];
    const name = namePool[Math.floor(Math.random() * namePool.length)];

    const attributes = ['strength', 'vitality', 'agility', 'intelligence', 'perception'];
    // Pick exactly 2 attributes to satisfy the 70% single-stat limit
    const selectedAttributes = [];
    while (selectedAttributes.length < 2) {
        const attr = attributes[Math.floor(Math.random() * attributes.length)];
        if (!selectedAttributes.includes(attr)) selectedAttributes.push(attr);
    }

    // Distribute budget (30% to 70% per attribute)
    const minPercent = 0.3;
    const maxPercent = 0.7;
    const firstAttrPercent = Math.random() * (maxPercent - minPercent) + minPercent;

    let val1 = Math.round(budget * firstAttrPercent);
    // Ensure it doesn't violate the 70% rule due to rounding
    if (val1 > Math.floor(budget * 0.7)) val1 = Math.floor(budget * 0.7);
    if (val1 < Math.ceil(budget * 0.3)) val1 = Math.ceil(budget * 0.3);

    const val2 = budget - val1;

    const stats = {
        strength: 0,
        vitality: 0,
        agility: 0,
        intelligence: 0,
        perception: 0
    };

    stats[selectedAttributes[0]] = val1;
    stats[selectedAttributes[1]] = val2;

    return {
        itemId: crypto.randomUUID(),
        name: name,
        type: type,
        rarity: rarity,
        stats: stats,
        isEquipped: false,
        equippedTo: null,
        acquiredAt: new Date()
    };
};

/**
 * Equips an item to a hunter.
 * @param {Object} dbUser - User document
 * @param {string} itemId - ID of item in inventory
 * @param {number} hunterInstanceId - Instance ID of the hunter
 * @returns {Object} - Result status { success: boolean, message: string }
 */
const equipItem = async (dbUser, itemId, hunterInstanceId) => {
    const item = dbUser.inventory.find(i => i.itemId === itemId);
    if (!item) return { success: false, message: 'Item not found in inventory.' };

    const hunter = dbUser.hunters.find(h => h.instanceId === hunterInstanceId);
    if (!hunter) return { success: false, message: 'Hunter not found.' };

    // Check Level Requirement
    const req = CONSTANTS.ITEMS.LEVEL_REQUIREMENTS[item.rarity.toUpperCase()];
    if (dbUser.level < req) {
        return { success: false, message: `User level ${req} required for ${item.rarity} items.` };
    }

    // Unequip existing item in that slot
    const slot = item.type.toLowerCase();
    const existingItemId = hunter.equipment[slot];
    if (existingItemId) {
        await unequipItem(dbUser, hunterInstanceId, slot);
    }

    // Equip new item
    item.isEquipped = true;
    item.equippedTo = hunterInstanceId;
    hunter.equipment[slot] = itemId;

    return { success: true, message: `Equipped ${item.name} to ${hunter.name}.` };
};

/**
 * Unequips an item from a hunter slot.
 */
const unequipItem = async (dbUser, hunterInstanceId, slot) => {
    const hunter = dbUser.hunters.find(h => h.instanceId === hunterInstanceId);
    if (!hunter || !hunter.equipment[slot]) return { success: false };

    const itemId = hunter.equipment[slot];
    const item = dbUser.inventory.find(i => i.itemId === itemId);

    if (item) {
        item.isEquipped = false;
        item.equippedTo = null;
    }

    hunter.equipment[slot] = null;
    return { success: true };
};

/**
 * Calculates total attribute bonuses from items.
 */
const getItemAttributeBonuses = (dbUser, hunterInstanceId) => {
    const bonuses = { strength: 0, vitality: 0, agility: 0, intelligence: 0, perception: 0 };
    const equippedItems = dbUser.inventory.filter(i => i.isEquipped && i.equippedTo === hunterInstanceId);

    equippedItems.forEach(item => {
        for (const attr in item.stats) {
            bonuses[attr] += item.stats[attr] || 0;
        }
    });

    return bonuses;
};

module.exports = {
    generateItem,
    equipItem,
    unequipItem,
    getItemAttributeBonuses
};
