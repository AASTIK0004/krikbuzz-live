const express = require("express");
const router = express.Router();

const Prediction = require("../models/Prediction");
const Match = require("../models/Match");
const auth = require("../middleware/auth");
const { withMatchLock } = require("../services/matchLock");

// Submit a prediction for the next three deliveries
router.post("/", auth, async (req, res) => {
    try {
        const { matchId, predictedBucket } = req.body;
        const allowedBuckets = ["0-5", "6-10", "11+"];

        if (
            matchId !== "demo" ||
            !allowedBuckets.includes(predictedBucket)
        ) {
            return res.status(400).json({
                message: "Invalid match or prediction bucket"
            });
        }

        const prediction = await withMatchLock(async () => {
            const match = await Match.findOne({ matchId });

            if (!match || match.status !== "live") {
                return null;
            }

            const startSeq = match.lastSeq + 1;

            return await Prediction.create({
                userId: req.user.id || req.user._id,
                matchId,
                startSeq,
                endSeq: startSeq + 2,
                predictedBucket
            });
        });

        if (!prediction) {
            return res.status(400).json({
                message: "Match is not live"
            });
        }

        return res.status(201).json({
            message: "Prediction submitted",
            prediction
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Prediction already submitted"
            });
        }

        console.error("Prediction submission error:", error);

        return res.status(500).json({
            message: "Could not submit prediction"
        });
    }
});

// Get the logged-in user's prediction history
router.get("/me", auth, async (req, res) => {
    try {
        const predictions = await Prediction.find({
            userId: req.user.id || req.user._id
        }).sort({ createdAt: -1 });

        return res.json(predictions);
    } catch (error) {
        console.error("Prediction history error:", error);

        return res.status(500).json({
            message: "Could not fetch prediction history"
        });
    }
});

// Get the leaderboard
router.get("/leaderboard", async (req, res) => {
    try {
        const leaderboard = await Prediction.aggregate([
            {
                $group: {
                    _id: "$userId",
                    totalPoints: { $sum: "$points" },
                    correctPredictions: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", "correct"] },
                                1,
                                0
                            ]
                        }
                    }
                }
            },
            { $sort: { totalPoints: -1, _id: 1 } },
            { $limit: 50 },
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "_id",
                    as: "user"
                }
            },
            { $unwind: "$user" },
            {
                $project: {
                    _id: 0,
                    userId: "$_id",
                    name: "$user.name",
                    totalPoints: 1,
                    correctPredictions: 1
                }
            }
        ]);

        return res.json(leaderboard);
    } catch (error) {
        console.error("Leaderboard error:", error);

        return res.status(500).json({
            message: "Could not fetch leaderboard"
        });
    }
});

module.exports = router;