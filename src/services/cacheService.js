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

            console.log(`Cached ${this.hunters.length} hunter templates`);
            return true;
        } catch (error) {
            console.error('Error loading hunters into cache:', error);
            this.hunters = [];
            return false;
        }
    }

    /**
     * Load all monsters into cache
     */
    async loadMonsters() {
        try {
            this.monsters = await Monster.find().lean();
            console.log(`Cached ${this.monsters.length} monster templates`);
            return true;
        } catch (error) {
            console.error('Error loading monsters into cache:', error);
            this.monsters = [];
            return false;
        }
    }

    /**
     * Initialize or refresh cache
     */
    async refresh() {
        console.log('Refreshing cache...');
        const results = await Promise.all([
            this.loadHunters(),
            this.loadMonsters()
        ]);

        const ok = results.every(Boolean);
        if (ok) {
            this.lastUpdate = Date.now();
            console.log('Cache refreshed successfully');
        } else {
            this.lastUpdate = null;
            console.warn('Cache refresh incomplete; will retry on next request.');
        }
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
     * Get hunter by hunterId (cached)
     */
    async getHunterById(hunterId) {
        if (!this.isValid()) {
            await this.refresh();
        }
        return (this.hunters || []).find(h => h.hunterId === hunterId);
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
        console.log('Cache invalidated');
    }
}

// Export singleton instance
module.exports = new CacheService();
