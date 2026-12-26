const mongoose = require("mongoose");

const predictionSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        matchId: {
            type: String,
            required: true
        },

        startSeq: {
            type: Number,
            required: true
        },

        endSeq: {
            type: Number,
            required: true
        },

        predictedBucket: {
            type: String,
            enum: ["0-5", "6-10", "11+"],
            required: true
        },

        actualRuns: {
            type: Number,
            default: null
        },

        status: {
            type: String,
            enum: ["pending", "correct", "incorrect"],
            default: "pending"
        },

        points: {
            type: Number,
            default: 0
        }
    },
    {
        timestamps: true
    }
);

// One prediction per user for the same three-ball window
predictionSchema.index(
    {
        userId: 1,
        matchId: 1,
        startSeq: 1
    },
    {
        unique: true
    }
);

module.exports = mongoose.model(
    "Prediction",
    predictionSchema
);