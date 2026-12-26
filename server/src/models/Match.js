const mongoose = require("mongoose");

const matchSchema = new mongoose.Schema({
    matchId: {
        type: String,
        required: true,
        unique: true
    },
    teamA: {
        type: String,
        required: true
    },
    teamB: {
        type: String,
        required: true
    },
    battingTeam: {
        type: String,
        required: true
    },
    innings: {
        type: Number,
        default: 1
    },
    runs: {
        type: Number,
        default: 0
    },
    wickets: {
        type: Number,
        default: 0
    },
    legalBalls: {
        type: Number,
        default: 0
    },
    lastSeq: {
        type: Number,
        default: 0
    },
    firstInningsRuns: {
    type: Number,
    default: 0
},
result: {
    type: String,
    default: ""
},
completedAt: {
    type: Date,
    default: null
},
status: {
    type: String,
    enum: ["live", "completed"],
    default: "live"
}
}, {
    timestamps: true
});

module.exports = mongoose.model("Match", matchSchema);