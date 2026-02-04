const mongoose = require('mongoose');

const gateRunSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    gateId: { type: String, required: true }, // e.g., "E-1"
    rank: { type: String, required: true, enum: ['E', 'D', 'C', 'B', 'A', 'S'] },

    currentFloor: { type: Number, default: 1 },
    maxFloors: { type: Number, required: true },
    totalFloors: { type: Number, required: true },

    // Persistence
    currentHp: { type: Number, required: true }, // Snapshotted HP
    maxHp: { type: Number, required: true }, // Snapshotted MaxHP (to handle gear changes mid-run exploit prevention)

    // Rewards Bank (Strict Banking)
    accumulatedRewards: {
        xp: { type: Number, default: 0 },
        gold: { type: Number, default: 0 },
        items: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Item' }], // Store Item IDs or Objects
        essence: { type: Number, default: 0 }
    },
    bankedRewards: {
        xp: { type: Number, default: 0 },
        gold: { type: Number, default: 0 },
        items: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Item' }], // Store Item IDs or Objects
        essence: { type: Number, default: 0 }
    },

    // Risk & Corruption
    riskLevel: { type: Number, default: 0 },
    corruptionLevel: { type: Number, default: 0 },
    adrenalineActive: { type: Boolean, default: false },
    ariseAvailable: { type: Boolean, default: false },
    ariseMonster: {
        monsterId: { type: Number },
        name: { type: String },
        rarity: { type: String },
        level: { type: Number },
        origin: { type: String },
        attributes: {
            str: { type: Number },
            vit: { type: Number },
            agi: { type: Number },
            int: { type: Number },
            per: { type: Number }
        },
        timestamp: { type: Date }
    },
    temporaryShadow: {
        name: { type: String },
        level: { type: Number },
        acquiredAt: { type: Date }
    },

    // State Management
    status: { type: String, enum: ['ACTIVE', 'COMPLETED', 'FAILED', 'RETREATED'], default: 'ACTIVE' },
    messageId: { type: String }, // ID of the bot's interaction message (to edit/disable)
    channelId: { type: String },

    createdAt: { type: Date, default: Date.now, expires: 86400 } // Auto-expire after 24h (Garbage Collection)
});

// Compound index to ensure one active run per user? 
// Actually, we might want to check this manually to allow "History". 
// But strictly one ACTIVE run.
gateRunSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('GateRun', gateRunSchema);
