const mongoose = require("mongoose");

const chatSchema = new mongoose.Schema(
    {
        matchId: {
            type: String,
            required: true,
            index: true
        },

        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        message: {
            type: String,
            required: true,
            trim: true,
            maxlength: 300
        }
    },
    {
        timestamps: true
    }
);

chatSchema.index({ matchId: 1, createdAt: -1 });

module.exports = mongoose.model("Chat", chatSchema);