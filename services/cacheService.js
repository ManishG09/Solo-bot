/**
 * Cache Service
 * Provides in-memory caching for frequently accessed static data
 */

const Hunter = require('../models/Hunter');
const Monster = require('../models/Monster');

class CacheService {
    constructor() {
        this.hunters = null;
        this.monsters = null;
        this.huntersByRarity = {};
        this.monstersByLevelRange = {};
        this.lastUpdate = null;
        this.cacheDuration = 5 * 60 * 1000; // 5 minutes
    }

    /**
     * Check if cache is still valid
     */
    isValid() {
        if (!this.lastUpdate) return false;
        return (Date.now() - this.lastUpdate) < this.cacheDuration;
    }

    /**
     * Load all hunters into cache
     */
    async loadHunters() {
        try {
            this.hunters = await Hunter.find().lean();

            // Group by rarity for faster lookups
            this.huntersByRarity = {
                'Common': this.hunters.filter(h => h.rarity === 'Common'),
                'Rare': this.hunters.filter(h => h.rarity === 'Rare'),
                'Epic': this.hunters.filter(h => h.rarity === 'Epic')
            };

            console.log(`✅ Cached ${this.hunters.length} hunter templates`);
        } catch (error) {
            console.error('Error loading hunters into cache:', error);
            this.hunters = [];
        }
    }

    /**
     * Load all monsters into cache
     */
    async loadMonsters() {
        try {
            this.monsters = await Monster.find().lean();
            console.log(`✅ Cached ${this.monsters.length} monster templates`);
        } catch (error) {
            console.error('Error loading monsters into cache:', error);
            this.monsters = [];
        }
    }

    /**
     * Initialize or refresh cache
     */
    async refresh() {
        console.log('🔄 Refreshing cache...');
        await Promise.all([
            this.loadHunters(),
            this.loadMonsters()
        ]);
        this.lastUpdate = Date.now();
        console.log('✅ Cache refreshed successfully');
    }

    /**
     * Get hunters by rarity (cached)
     */
    async getHuntersByRarity(rarity) {
        if (!this.isValid()) {
            await this.refresh();
        }
        return this.huntersByRarity[rarity] || [];
    }

    /**
     * Get all hunters (cached)
     */
    async getAllHunters() {
        if (!this.isValid()) {
            await this.refresh();
        }
        return this.hunters || [];
    }

    /**
     * Get all monsters (cached)
     */
    async getAllMonsters() {
        if (!this.isValid()) {
            await this.refresh();
        }
        return this.monsters || [];
    }

    /**
     * Get monsters for player level (cached)
     */
    async getMonstersForLevel(playerLevel) {
        if (!this.isValid()) {
            await this.refresh();
        }

        return (this.monsters || []).filter(m =>
            m.minPlayerLevel <= playerLevel &&
            (!m.maxPlayerLevel || playerLevel <= m.maxPlayerLevel)
        );
    }

    /**
     * Invalidate cache (call after database updates)
     */
    invalidate() {
        this.hunters = null;
        this.monsters = null;
        this.huntersByRarity = {};
        this.lastUpdate = null;
        console.log('🗑️ Cache invalidated');
    }
}

// Export singleton instance
module.exports = new CacheService();
