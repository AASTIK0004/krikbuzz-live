const Ball = require("../models/Ball");
const express = require("express");
const Match = require("../models/Match");

const router = express.Router();

// Get all matches
router.get("/", async (req, res) => {
    try {
        const matches = await Match.find();

        return res.status(200).json({ matches });

    } catch (error) {
        return res.status(500).json({
            message: "Server error"
        });
    }
});

// Get a particular match
router.get("/:id", async (req, res) => {
    try {
        const match = await Match.findOne({
            matchId: req.params.id
        });

        if (!match) {
            return res.status(404).json({
                message: "Match not found"
            });
        }

        return res.status(200).json({ match });

    } catch (error) {
        return res.status(500).json({
            message: "Server error"
        });
    }
});
// Get ball-by-ball events after a given sequence number
router.get("/:id/balls", async (req, res) => {
    try {
        const since = Number(req.query.since ?? 0);

        if (!Number.isInteger(since) || since < 0) {
            return res.status(400).json({
                message: "Invalid since value"
            });
        }

        const match = await Match.findOne({
            matchId: req.params.id
        });

        if (!match) {
            return res.status(404).json({
                message: "Match not found"
            });
        }

        const balls = await Ball.find({
            matchId: req.params.id,
            seq: { $gt: since }
        }).sort({ seq: 1 });

        return res.status(200).json({ balls });

    } catch (error) {
        return res.status(500).json({
            message: "Server error"
        });
    }
});
module.exports = router;