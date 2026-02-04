const mongoose = require('mongoose');

const ShadowSchema = new mongoose.Schema({
    ownerId: { type: String, required: true, index: true }, // Discord User ID
    originalName: { type: String, required: true }, // e.g., "Igrayne"
    shadowName: { type: String, required: true }, // e.g., "Igritis"
    rank: {
        type: String,
        enum: ['Normal', 'Elite', 'Knight', 'Commander', 'Marshal'],
        default: 'Normal'
    },
    level: { type: Number, default: 1 },
    xp: { type: Number, default: 0 },

    // Core Stats (Derived from original mob + rank bonus)
    stats: {
        hp: { type: Number, required: true },
        attack: { type: Number, required: true },
        defense: { type: Number, required: true },
        speed: { type: Number, required: true }
    },

    acquiredAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Shadow', ShadowSchema);
