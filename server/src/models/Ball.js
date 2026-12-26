const mongoose = require("mongoose");

const ballSchema = new mongoose.Schema({
    matchId: {
        type: String,
        required: true
    },
    seq: {
        type: Number,
        required: true
    },
    innings: {
        type: Number,
        required: true
    },
    legalBalls: {
        type: Number,
        required: true
    },
    runs: {
        type: Number,
        default: 0
    },
    wicket: {
        type: Boolean,
        default: false
    },
    extraType: {
        type: String,
        enum: ["none", "wide", "no-ball", "bye", "leg-bye"],
        default: "none"
    },
    extraRuns: {
        type: Number,
        default: 0
    },
    commentary: {
        type: String,
        default: ""
    }
}, {
    timestamps: true
});

ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });

module.exports = mongoose.model("Ball", ballSchema);