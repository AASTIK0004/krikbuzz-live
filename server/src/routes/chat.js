const express = require("express");
const router = express.Router();

const Chat = require("../models/Chat");
const Match = require("../models/Match");
const auth = require("../middleware/auth");

const { broadcastChat } = require("../services/websocket");
const { moderateChat } = require("../services/aiModeration");

const messageHistory = new Map();

// POST /api/chat
router.post("/", auth, async (req, res) => {
    try {
        const { matchId, message } = req.body;
        const userId = req.user.id || req.user.userId || req.user._id;

        if (
            typeof matchId !== "string" ||
            typeof message !== "string" ||
            !message.trim() ||
            message.trim().length > 300
        ) {
            return res.status(400).json({
                message: "Valid matchId and message (1-300 characters) required"
            });
        }

        const match = await Match.findOne({ matchId });

        if (!match) {
            return res.status(404).json({
                message: "Match not found"
            });
        }

        // Allow a maximum of 5 messages per 10 seconds per user.
        const now = Date.now();
        const key = String(userId);
        const recent = (messageHistory.get(key) || [])
            .filter(time => now - time < 10000);

        if (recent.length >= 5) {
            return res.status(429).json({
                message: "Too many messages. Please wait a few seconds."
            });
        }

        recent.push(now);
        messageHistory.set(key, recent);

        // Moderate before saving or broadcasting.
        let moderation;

        try {
            moderation = await moderateChat(message.trim());
        } catch (error) {
            console.error("Moderation service error:", error.message);

            return res.status(503).json({
                message: "Chat moderation is temporarily unavailable. Try again."
            });
        }

        if (!moderation.allowed) {
            return res.status(400).json({
                message: "Message rejected by moderation."
            });
        }

        const chat = await Chat.create({
            matchId,
            userId,
            message: message.trim()
        });

        await chat.populate("userId", "name");

        broadcastChat(matchId, chat);

        return res.status(201).json({
            message: "Chat sent",
            chat
        });
    } catch (error) {
        console.error("Chat error:", error.message);

        return res.status(500).json({
            message: "Could not send chat"
        });
    }
});

// GET /api/chat/:matchId
router.get("/:matchId", async (req, res) => {
    try {
        const chats = await Chat.find({
            matchId: req.params.matchId
        })
            .sort({ createdAt: -1 })
            .limit(50)
            .populate("userId", "name")
            .lean();

        return res.json({
            chats: chats.reverse()
        });
    } catch (error) {
        return res.status(500).json({
            message: "Could not retrieve chat"
        });
    }
});

module.exports = router;