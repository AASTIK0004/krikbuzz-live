const express = require("express");

const Match = require("../models/Match");
const Ball = require("../models/Ball");

const askMatch = require("../services/askMatch");

const router = express.Router();

// POST /api/ask/:matchId
router.post("/:matchId", async (req, res) => {
    try {
        const { matchId } = req.params;
        const { question } = req.body;

        if (
            typeof question !== "string" ||
            !question.trim() ||
            question.length > 500
        ) {
            return res.status(400).json({
                message: "Enter a question of up to 500 characters."
            });
        }

        const match = await Match.findOne({
            matchId
        }).lean();

        if (!match) {
            return res.status(404).json({
                message: "Match not found."
            });
        }

        const balls = await Ball.find({
            matchId
        })
            .sort({ seq: -1 })
            .limit(10)
            .lean();

        const result = await askMatch(
            question.trim(),
            match,
            balls
        );

        if (result.busy) {
            return res.status(429).json({
                message: "AI is busy. Please try again shortly.",
                retryAfter: result.retryAfter
            });
        }

        return res.status(200).json({
            matchId,
            question: question.trim(),
            answer: result.answer
        });

    } catch (error) {
        console.error("Ask route error:", error.message);

        return res.status(500).json({
            message: "Could not answer the question."
        });
    }
});

module.exports = router;