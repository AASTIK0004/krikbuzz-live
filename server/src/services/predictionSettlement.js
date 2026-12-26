const Prediction = require("../models/Prediction");
const Ball = require("../models/Ball");

const getBucket = (runs) => {
    if (runs <= 5) return "0-5";
    if (runs <= 10) return "6-10";
    return "11+";
};

const settlePredictions = async (matchId, latestSeq) => {
    const predictions = await Prediction.find({
        matchId,
        status: "pending",
        endSeq: { $lte: latestSeq }
    });

    for (const prediction of predictions) {
        const balls = await Ball.find({
            matchId,
            seq: {
                $gte: prediction.startSeq,
                $lte: prediction.endSeq
            }
        }).sort({ seq: 1 }).lean();

        // Wait until all three deliveries are available
        if (balls.length !== 3) continue;

        const actualRuns = balls.reduce((total, ball) => {
            return total + ball.runs + (ball.extraRuns || 0);
        }, 0);

        const correct =
            getBucket(actualRuns) === prediction.predictedBucket;

        await Prediction.updateOne(
            {
                _id: prediction._id,
                status: "pending"
            },
            {
                $set: {
                    actualRuns,
                    status: correct ? "correct" : "incorrect",
                    points: correct ? 10 : 0
                }
            }
        );
    }
};

module.exports = { settlePredictions };