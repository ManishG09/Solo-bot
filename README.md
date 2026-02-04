# Solo Leveling Discord RPG Bot

A Discord RPG bot inspired by the "Solo Leveling" manhwa/anime.

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your credentials

# Seed database
node scripts/seedDatabase.js

# Start bot
node index.js
```

## 📖 Full Documentation

**For detailed information about the project, see [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)**

This includes:
- Complete feature list
- Database models
- Game balance constants
- Command reference
- Recent updates

## 🎮 Core Features

- **Tutorial System** - 9-step onboarding with class selection
- **Hunt System** - Battle monsters with 40% key drop rate
- **Gate System** - Select from 5 E-rank dungeons with unique bosses
- **Daily Quest System** - Complete 3 tasks in 24 hours for rewards
- **Arise System** - Extract shadows from defeated bosses (Level 5+)
- **Profile System** - Track progress, wins, shadows, and more

## 🛠️ Tech Stack

- Node.js
- discord.js v14
- MongoDB with Mongoose

## 📝 Important Files

- `PROJECT_SUMMARY.md` - Complete project documentation
- `commands/` - All bot commands
- `models/` - Database schemas
- `services/` - Business logic
- `utils/constants.js` - Game balance values

## 🔧 Developer Commands

Use `/dev` command (bot owner only):
- `/dev gold <amount>` - Add gold
- `/dev keys <amount>` - Add keys
- `/dev cooldown` - Reset cooldowns
- `/dev level <level>` - Set level
- `/dev reset` - Delete account

## 📊 Current Status

**MVP Complete** ✅
- Tutorial, Hunt, Gate, Arise, Daily Quest systems
- 20 monsters, 7 gate bosses
- Profile, Leaderboard, Help commands

**Planned Features**
- Tower System (250 floors)
- Shop Redesign
- PvP, Guilds, Events

---

*See [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md) for full details*
