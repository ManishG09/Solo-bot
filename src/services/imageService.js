const { Jimp } = require('jimp');
const path = require('path');

const ASSETS_DIR = path.join(__dirname, '..', 'assets');
const VS_LOGO_PATH = path.join(ASSETS_DIR, 'vs_logo.png');
const BACKGROUND_PATH = path.join(ASSETS_DIR, 'battle_bg.png');
const HUNTER_TEST_PATH = path.join(ASSETS_DIR, 'hunter_test.png');
const MONSTER_TEST_PATH = path.join(ASSETS_DIR, 'monster_test.png');

console.log('[ImageService] Module initialized with LOCAL ASSETS ONLY.');

const ImageService = {
    // Cache for static assets
    cache: {
        background: null,
        vsLogo: null,
        hunterTest: null,
        monsterTest: null
    },

    // Kept for compatibility but unused
    async loadRemoteImage(url) {
        return null;
    },

    async _loadStaticAssets() {
        if (this.cache.background) return; // Already loaded

        try {
            console.log('[ImageService] Loading static assets into memory...');

            // Parallel load
            const [bg, logo, hunter, monster] = await Promise.all([
                Jimp.read(BACKGROUND_PATH),
                Jimp.read(VS_LOGO_PATH),
                Jimp.read(HUNTER_TEST_PATH),
                Jimp.read(MONSTER_TEST_PATH)
            ]);

            // Pre-process assets
            this.cache.background = await bg.resize({ w: 1200, h: 600 });
            this.cache.vsLogo = await logo.resize({ w: 300, h: 300 });

            // Store raw assets for resizing later effectively
            this.cache.hunterTest = hunter;
            this.cache.monsterTest = monster;

            console.log('[ImageService] Static assets cached successfully.');
        } catch (error) {
            console.error('[ImageService] Failed to load static assets:', error);
            throw error;
        }
    },

    async generateBattleImage(hUrl, mUrl) {
        // console.log('[ImageService] --- generateBattleImage (CACHED MODE) START ---');

        try {
            await this._loadStaticAssets();

            // Clone background from cache - fast!
            const canvas = this.cache.background.clone();

            // 1. Process Hunter (Clone & Resize)
            try {
                // In future: Load hUrl if remote. For now, use cached test asset
                const hImg = this.cache.hunterTest.clone();
                hImg.resize({ w: 450, h: 600 });
                canvas.composite(hImg, 50, 0);
            } catch (e) {
                console.log('[ImageService] Hunter layout error:', e.message);
            }

            // 2. Process Monster (Clone & Resize)
            try {
                const mImg = this.cache.monsterTest.clone();
                mImg.resize({ w: 450, h: 600 });
                canvas.composite(mImg, 700, 0);
            } catch (e) {
                console.log('[ImageService] Monster layout error:', e.message);
            }

            // 3. VS Logo (Clone & Composite)
            // Center calculation: (1200 - 300) / 2 = 450
            const vsLogo = this.cache.vsLogo; // No need to clone if not modifying
            canvas.composite(vsLogo, 450, 150);

            // 4. Get Buffer
            const final = await canvas.getBuffer('image/png');
            // console.log(`[ImageService] Generated buffer: ${final.length} bytes`);
            return final;

        } catch (err) {
            console.log(`[ImageService] FATAL ERROR: ${err.message}`);
            if (err.stack) console.log(err.stack);

            // Fallback: Try to just return background if cache exists
            if (this.cache.background) {
                return await this.cache.background.getBuffer('image/png');
            }
            return null;
        }
    }
};

module.exports = ImageService;
