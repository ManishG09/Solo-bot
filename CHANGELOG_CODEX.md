# Codex Change Log

## 2026-02-03
- Initialized change log for production refactor + scale fixes.

- Refactor: moved core code into `src/` (commands, config, models, services, utils, scripts, data, assets) and added thin root `index.js` that delegates to `src/index.js`.
- Added `src/app/bootstrap.js`, `src/app/client.js`, `src/app/router.js` for structured startup, command loading, and routing.
- Added centralized logger (`src/utils/logger.js`) and global error handling (`src/middlewares/errorHandler.js`).
- Added in-memory rate limiter (`src/middlewares/rateLimiter.js`) to protect high-volume commands.
- Updated `.env` path resolution for new structure (`src/config/index.js`).
- Hardened cache refresh behavior to avoid caching empty data on failure (`src/services/cacheService.js`).
- Fixed hunt reroll scaling inputs and made hunt UI resilient if image generation fails (`src/commands/hunt.js`).
- Corrected status effect processing for burn/bleed and tracked burn source ATK (`src/services/battleService.js`).
- Added safe instance ID generator and switched user/reward/gacha/migration to use it (`src/utils/id.js`, `src/services/userService.js`, `src/services/rewardService.js`, `src/services/gachaService.js`, `src/scripts/migrateInstanceIds.js`).
- Removed global uniqueness constraint on hunter instanceId to prevent collisions at scale (`src/models/User.js`).
- Fixed equipment lookup typo (`equippedToFirst` -> `equippedTo`) (`src/services/systemUI.js`).
- Added SR rarity color (`src/services/gachaService.js`).
- Updated test imports to new `src/` layout (`tests/*`).

Notes:
- If a unique index for `hunters.instanceId` already exists in MongoDB, it should be dropped manually to avoid write errors.
- Added cinematic narrative highlights to battle embeds to reduce log spam and improve feel (src/services/systemUI.js).
- Replaced broken emoji placeholders in battle embeds with ASCII-safe labels and bars to avoid garbled output (src/services/systemUI.js).
- Switched result embed labels to ASCII-safe text to avoid garbled emojis (src/services/systemUI.js).
- Removed garbled emoji labels in hunt result/level-up/key fields to keep logs ASCII-safe (src/commands/hunt.js).
- Set global battle update delay to 5s and wired Hunt/Gate/Tower/Battle loops to use TIMEOUTS.TURN_DELAY (src/utils/constants.js, src/commands/hunt.js, src/commands/gate.js, src/commands/tower.js, src/services/battleService.js).
- Replaced remaining hunt UI labels/buttons with ASCII-only text for stable rendering (src/commands/hunt.js).
- Converted battle/system UI strings to ASCII-safe tags (no emojis) for stable rendering (src/services/systemUI.js, src/services/battleService.js, src/services/gachaService.js, src/commands/hunt.js).
- Added hunter embed support for user avatar thumbnail and full hunter image (for Cloudinary later) (src/services/systemUI.js, src/commands/hunter.js).
- Added ASCII-only hunter UI labels and messages; added !view alias command and default placeholder image for hunter embeds (src/commands/hunter.js, src/commands/view.js, src/services/systemUI.js).
- Condensed battle logs to 3-4 readable lines per round with speed/status/hunter/enemy entries (src/services/systemUI.js).
- Fixed gate battle error by restoring CONSTANTS import in src/commands/gate.js.
- Updated rarity multipliers to C/R/SR/SSR/UR/MYTHIC and added normalization to support legacy labels (src/utils/constants.js, src/utils/statCalculator.js).
- Implemented new gacha rates and pity tiers (SR/UR/MYTHIC) and updated rarity enums to C/R/SR/SSR/UR/MYTHIC (src/utils/constants.js, src/services/gachaService.js, src/models/User.js, src/models/Hunter.js, src/utils/statCalculator.js).
- Adjusted star mapping so C=1, R=2, SR=3, SSR=4, UR=5, MYTHIC=6 (src/models/Hunter.js, src/services/gachaService.js).
- Implemented burn command safety gating, confirmations, and atomic burn/medal grant flow with cooldowns and anti-exploit checks (src/commands/burn.js).
- Added burn cooldown transparency message and a /hunter fav toggle to favorite hunters (favorites cannot be burned) (src/commands/burn.js, src/commands/hunter.js).
- Aligned active skill system: equipped skill enforcement, removed signature-skill combat usage, removed passive mana regen, single-stat scaling, and updated skill data to single-purpose effects (src/services/battleService.js, src/services/skillService.js, src/data/signatureSkills.json, src/models/User.js).
- Replaced hunter templates and skill list with provided Solo Leveling hunter set and 3-skill kits (src/data/hunters.json, src/data/signatureSkills.json).
- Replaced hunter templates with new base stat table (18 hunters) and reset base stats to provided values (src/data/hunters.json).
- Replaced monster templates with new mob list and safe defaults compatible with scaling and combat engine (src/data/monsters.json).
- Aligned Gate system: level-based gate locks, GateRun state fields, floor types, risk/corruption modifiers, generic Dungeon Break, temporary Arise via GateRun, and mob data without base stats (src/commands/gate.js, src/services/gateService.js, src/models/GateRun.js, src/services/dungeonBreakService.js, src/commands/arise.js, src/services/battleService.js, src/models/Monster.js, src/data/monsters.json).
