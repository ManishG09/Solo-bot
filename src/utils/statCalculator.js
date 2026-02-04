/**
 * Stat Calculator Utility
 * Centralizes all stat calculation logic to eliminate code duplication.
 *
 * Handles:
 * - Attribute → Combat stat conversion
 * - Rarity multipliers
 * - Class modifiers
 * - Ascension bonuses (+5% per star)
 * - Shadow stat calculation (70% of monster)
 * - Mana regeneration by class
 * - Level scaling bonuses
 * - Stat bias for different entity types
 */

const CONSTANTS = require('./constants');

class StatCalculator {
    constructor() {
        // Attribute to Combat Stat formulas (v1.2 Antigravity Core)
        this.FORMULAS = {
            attack: (attr) => (attr.str * 2.0) + (attr.agi * 0.8) + (attr.int * 0.5),
            defense: (attr) => (attr.vit * 1.8) + (attr.str * 0.7) + (attr.per * 0.5),
            hp: (attr) => 50 + (attr.vit * 6.0) + (attr.str * 1.5),
            speed: (attr) => (attr.agi * 1.6) + (attr.per * 1.0),
            critPercent: (attr) => Math.min(attr.per * 0.15, 25) // Max 25% crit
        };

        // Rarity multipliers (affects all combat stats)
        this.RARITY_MULTIPLIERS = {
            'C': 1.00,
            'R': 1.20,
            'SR': 1.60,
            'SSR': 2.00,
            'UR': 2.60,
            'MYTHIC': 3.40
        };

        // Class-specific attribute growth per level
        this.CLASS_GROWTH = {
            'Tanker': { str: 1, vit: 2, agi: 0, int: 0, per: 0 },
            'Tank': { str: 1, vit: 2, agi: 0, int: 0, per: 0 }, // Alias
            'Assassin': { str: 1, vit: 0, agi: 2, int: 0, per: 0 },
            'Mage': { str: 0, vit: 0, agi: 0, int: 2, per: 1 },
            'Fighter': { str: 2, vit: 1, agi: 0, int: 0, per: 0 },
            'Healer': { str: 0, vit: 1, agi: 0, int: 1, per: 1 },
            'Ranger': { str: 0, vit: 0, agi: 2, int: 0, per: 1 }
        };

        // Mana regeneration by class
        this.MANA_REGEN_BASE = 20;
        this.CLASS_MANA_BONUS = {
            'Mage': 5,
            'Assassin': 3,
            'Healer': 2,
            'Fighter': 0,
            'Tank': -5,
            'Tanker': -5
        };

        // Stat bias for different entity types (internal scaling)
        this.STAT_BIAS = CONSTANTS.STAT_BIAS || {
            HUNTER: 1.0,
            SHADOW_SOLO: 0.8,
            SHADOW_RAID: 1.1,
            MONSTER: 1.0,
            RAID_BOSS: 1.2
        };

        // Internal scaling multiplier (10x for better precision)
        this.INTERNAL_SCALE = 10;
    }

    /**
     * Calculate base attributes with class growth
     * @param {Object} entity - Entity with current attributes
     * @param {string} jobClass - Class name
     * @param {number} levels - Number of levels to grow
     * @returns {Object} - Updated attributes
     */
    applyClassGrowth(entity, jobClass, levels = 1) {
        const growth = this.CLASS_GROWTH[jobClass] || this.CLASS_GROWTH['Fighter'];

        entity.str = (entity.str || 10) + (growth.str * levels);
        entity.vit = (entity.vit || 10) + (growth.vit * levels);
        entity.agi = (entity.agi || 10) + (growth.agi * levels);
        entity.int = (entity.int || 10) + (growth.int * levels);
        entity.per = (entity.per || 10) + (growth.per * levels);

        return entity;
    }

    /**
     * Calculate ascension bonus multiplier
     * @param {number} ascension - Ascension level (0-5 stars)
     * @returns {number} - Multiplier (e.g., 1.15 for 3 stars)
     */
    getAscensionMultiplier(ascension = 0) {
        const bonusPerStar = CONSTANTS.GACHA?.ASCENSION_STAT_BONUS || 0.05; // 5% per star
        return 1.0 + (ascension * bonusPerStar);
    }

    /**
     * Calculate mana regeneration rate
     * @param {string} jobClass - Class name
     * @returns {number} - Mana regen per turn
     */
    getManaRegen(jobClass = 'Fighter') {
        const bonus = this.CLASS_MANA_BONUS[jobClass] || 0;
        return this.MANA_REGEN_BASE + bonus;
    }

    /**
     * Extract attributes from entity
     * Handles both embedded and top-level attribute storage
     * @param {Object} entity - Entity object
     * @returns {Object} - { str, vit, agi, int, per }
     */
    extractAttributes(entity) {
        if (entity.attributes) {
            return {
                str: entity.attributes.str || entity.str || 10,
                vit: entity.attributes.vit || entity.vit || 10,
                agi: entity.attributes.agi || entity.agi || 10,
                int: entity.attributes.int || entity.int || 10,
                per: entity.attributes.per || entity.per || 10
            };
        }

        return {
            str: entity.str || 10,
            vit: entity.vit || 10,
            agi: entity.agi || 10,
            int: entity.int || 10,
            per: entity.per || 10
        };
    }

    /**
     * Calculate base combat stats from attributes (unscaled)
     * @param {Object} attributes - { str, vit, agi, int, per }
     * @param {Object} bonuses - Optional item/equipment bonuses
     * @returns {Object} - { attack, defense, hp, speed, critPercent }
     */
    calculateBaseStats(attributes, bonuses = null) {
        const attr = { ...attributes };

        // Apply item bonuses if provided
        if (bonuses) {
            attr.str += bonuses.strength || 0;
            attr.vit += bonuses.vitality || 0;
            attr.agi += bonuses.agility || 0;
            attr.int += bonuses.intelligence || 0;
            attr.per += bonuses.perception || 0;
        }

        return {
            attack: this.FORMULAS.attack(attr),
            defense: this.FORMULAS.defense(attr),
            hp: this.FORMULAS.hp(attr),
            speed: this.FORMULAS.speed(attr),
            critPercent: this.FORMULAS.critPercent(attr)
        };
    }

    /**
     * Calculate final combat stats with all multipliers
     * @param {Object} entity - Entity with attributes
     * @param {Object} options - Configuration options
     * @returns {Object} - Final combat stats
     */
    calculateCombatStats(entity, options = {}) {
        const {
            rarity = entity.rarity || 'Common',
            ascension = entity.ascension || 0,
            itemBonuses = null,
            entityType = 'HUNTER', // HUNTER, MONSTER, SHADOW_SOLO, SHADOW_RAID, RAID_BOSS
            context = 'NORMAL', // NORMAL, RAID
            applyInternalScale = true, // Apply 10x internal scaling
            playerStats = null // Resonance reference
        } = options;

        // 1. Extract attributes
        const attributes = this.extractAttributes(entity);

        // 2. Apply Player Resonance (10%)
        if (entityType === 'HUNTER' && playerStats) {
            attributes.str += Math.floor((playerStats.strength || 0) * 0.10);
            attributes.vit += Math.floor((playerStats.vitality || 0) * 0.10);
            attributes.agi += Math.floor((playerStats.agility || 0) * 0.10);
            attributes.int += Math.floor((playerStats.intelligence || 0) * 0.10);
            attributes.per += Math.floor((playerStats.perception || 0) * 0.10);
        }

        // 3. Calculate base stats
        const baseStats = this.calculateBaseStats(attributes, itemBonuses);

        // 3. Get multipliers
        const normalizedRarity = this.normalizeRarity(rarity);
        const rarityMult = this.RARITY_MULTIPLIERS[normalizedRarity] || 1.0;
        const ascensionMult = this.getAscensionMultiplier(ascension);
        const statBias = this.STAT_BIAS[entityType] || 1.0;
        const internalScale = applyInternalScale ? this.INTERNAL_SCALE : 1;

        // 4. Apply multipliers
        // Final = Base * Rarity * Ascension * StatBias * InternalScale
        const finalStats = {
            maxHp: Math.floor(baseStats.hp * rarityMult * ascensionMult * statBias * internalScale),
            attack: Math.floor(baseStats.attack * rarityMult * ascensionMult * statBias * internalScale),
            defense: Math.floor(baseStats.defense * rarityMult * ascensionMult * statBias * internalScale),
            speed: Math.floor(baseStats.speed * statBias * internalScale), // Speed not affected by rarity
            critPercent: baseStats.critPercent, // Crit not affected by multipliers
            specialPower: Math.floor((attributes.int + attributes.per) * statBias * internalScale)
        };

        return finalStats;
    }

    /**
     * Normalize rarity labels to canonical short codes (C/R/SR/SSR/UR/MYTHIC)
     * Accepts legacy labels for backward compatibility.
     * @param {string} rarity
     * @returns {string}
     */
    normalizeRarity(rarity = 'C') {
        const raw = String(rarity || '').toUpperCase();

        const legacyMap = {
            COMMON: 'C',
            RARE: 'R',
            EPIC: 'SR',
            SR: 'SR',
            SSR: 'SSR',
            UR: 'UR',
            MYTHIC: 'MYTHIC'
        };

        return legacyMap[raw] || raw || 'C';
    }

    /**
     * Sync hunter stats (for database documents)
     * Updates hunter.attack, hunter.defense, hunter.maxHp, hunter.speed
     * @param {Object} hunter - Hunter document or subdocument
     * @returns {Object} - Updated hunter
     */
    syncHunterStats(hunter) {
        const stats = this.calculateCombatStats(hunter, {
            rarity: hunter.rarity,
            ascension: hunter.ascension || 0,
            itemBonuses: null, // Items calculated separately in battle
            entityType: 'HUNTER',
            applyInternalScale: false // Database stats are not internally scaled
        });

        hunter.maxHp = stats.maxHp;
        hunter.attack = stats.attack;
        hunter.defense = stats.defense;
        hunter.speed = stats.speed;
        hunter.specialPower = stats.specialPower;

        return hunter;
    }

    /**
     * Calculate shadow stats from monster
     * Shadows have 70% of monster's stats (SHADOW_SOLO bias = 0.8)
     * @param {Object} monster - Monster template
     * @param {Object} options - Optional overrides
     * @returns {Object} - Shadow combat stats
     */
    calculateShadowStats(monster, options = {}) {
        const {
            context = 'SOLO', // SOLO or RAID
            level = monster.level || 1
        } = options;

        const entityType = context === 'RAID' ? 'SHADOW_RAID' : 'SHADOW_SOLO';

        // Shadows inherit monster attributes scaled by bias
        const shadowStats = this.calculateCombatStats(monster, {
            rarity: monster.rarity || 'Common',
            ascension: 0, // Shadows don't have ascension
            itemBonuses: null,
            entityType: entityType,
            applyInternalScale: true
        });

        return {
            level: level,
            maxHp: shadowStats.maxHp,
            attack: shadowStats.attack,
            defense: shadowStats.defense,
            speed: shadowStats.speed,
            // Store attributes (scaled)
            str: Math.floor((monster.str || 10) * this.STAT_BIAS[entityType]),
            vit: Math.floor((monster.vit || 10) * this.STAT_BIAS[entityType]),
            agi: Math.floor((monster.agi || 10) * this.STAT_BIAS[entityType]),
            int: Math.floor((monster.int || 10) * this.STAT_BIAS[entityType]),
            per: Math.floor((monster.per || 10) * this.STAT_BIAS[entityType])
        };
    }

    /**
     * Calculate shadow resonance bonus
     * Active Hunter receives 5% of total squad stats
     * @param {Array} shadowSquad - Array of shadow objects
     * @returns {Object} - Attribute bonuses { str, vit, agi, int, per }
     */
    calculateShadowResonance(shadowSquad) {
        if (!shadowSquad || shadowSquad.length === 0) {
            return { str: 0, vit: 0, agi: 0, int: 0, per: 0 };
        }

        const resonance = { str: 0, vit: 0, agi: 0, int: 0, per: 0 };
        const resonancePercent = 0.05; // 5% of shadow stats

        shadowSquad.forEach(shadow => {
            resonance.str += (shadow.str || 0) * resonancePercent;
            resonance.vit += (shadow.vit || 0) * resonancePercent;
            resonance.agi += (shadow.agi || 0) * resonancePercent;
            resonance.int += (shadow.int || 0) * resonancePercent;
            resonance.per += (shadow.per || 0) * resonancePercent;
        });

        return resonance;
    }

    /**
     * Calculate level scaling for monsters/raids
     * @param {Object} baseStats - Base combat stats
     * @param {number} level - Target level
     * @param {number} baseLevel - Base level (default 1)
     * @returns {Object} - Scaled stats
     */
    applyLevelScaling(baseStats, level, baseLevel = 1) {
        const levelDiff = level - baseLevel;
        const scalingFactor = 1.0 + (levelDiff * 0.05); // 5% per level

        return {
            maxHp: Math.floor(baseStats.maxHp * scalingFactor),
            attack: Math.floor(baseStats.attack * scalingFactor),
            defense: Math.floor(baseStats.defense * scalingFactor),
            speed: Math.floor(baseStats.speed * scalingFactor),
            specialPower: Math.floor(baseStats.specialPower * scalingFactor)
        };
    }
    /**
     * Calculate relative stats for an entity based on a reference (Hunter)
     * @param {Object} baseMob - Mob template or stats
     * @param {Object} hunterStats - Current combat stats of the player
     * @param {number} scaleMultiplier - How strong the mob should be relative to the hunter
     * @returns {Object} - Scaled mob stats
     */
    calculateRelativeStats(baseMob, hunterStats, scaleMultiplier = 0.8) {
        return {
            maxHp: Math.max(50, Math.floor(hunterStats.maxHp * scaleMultiplier * (baseMob.hpMod || 1.0))),
            attack: Math.max(5, Math.floor(hunterStats.attack * scaleMultiplier * (baseMob.atkMod || 1.0))),
            defense: Math.max(0, Math.floor(hunterStats.defense * scaleMultiplier * (baseMob.defMod || 1.0))),
            speed: Math.max(1, Math.floor(hunterStats.speed * scaleMultiplier * (baseMob.speedMod || 1.0))),
            specialPower: Math.floor(hunterStats.specialPower * scaleMultiplier)
        };
    }
}

// Export singleton instance
module.exports = new StatCalculator();
