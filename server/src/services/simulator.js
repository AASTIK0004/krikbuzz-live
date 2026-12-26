const { withMatchLock } = require("./matchLock");
const { settlePredictions } = require("./predictionSettlement");
const {
    broadcastBall,
    broadcastCommentary
} = require("./websocket");

const {
    fallbackCommentary,
    generateCommentary
} = require("./aiCommentary");

const Match = require("../models/Match");
const Ball = require("../models/Ball");

let timer = null;
let isProcessing = false;

// Generate a random delivery
const generateDelivery = () => {
    const random = Math.random();

    if (random < 0.05) {
        return {
            runs: 0,
            wicket: true,
            extraType: "none",
            extraRuns: 0
        };
    }

    if (random < 0.10) {
        return {
            runs: 0,
            wicket: false,
            extraType: "wide",
            extraRuns: 1
        };
    }

    if (random < 0.13) {
        return {
            runs: 0,
            wicket: false,
            extraType: "no-ball",
            extraRuns: 1
        };
    }

    const outcomes = [0, 1, 1, 1, 2, 2, 3, 4, 4, 6];

    const runs =
        outcomes[Math.floor(Math.random() * outcomes.length)];

    return {
        runs,
        wicket: false,
        extraType: "none",
        extraRuns: 0
    };
};

// Reset the scoreboard for a fresh match
const restartMatch = async (match) => {
    match.innings = 1;
    match.battingTeam = match.teamA;

    match.runs = 0;
    match.wickets = 0;
    match.legalBalls = 0;

    match.firstInningsRuns = 0;
    match.result = "";
    match.completedAt = null;
    match.status = "live";

    // Keep lastSeq increasing across matches
    await match.save();

    console.log("Fresh demo match started");
};

// Generate and save AI commentary in the background
const updateAICommentary = async (ball, delivery, context) => {
    try {
        const commentary = await generateCommentary(
            delivery,
            context
        );

        await Ball.updateOne(
            { _id: ball._id },
            { $set: { commentary } }
        );

        // Send updated commentary to frontend
        broadcastCommentary(
            ball.matchId,
            ball.seq,
            commentary
        );

        console.log(
            `AI commentary ${ball.seq}: ${commentary}`
        );

    } catch (error) {
        console.error(
            "Commentary update error:",
            error.message
        );
    }
};

// Generate one delivery
const simulateBall = async () => {
    if (isProcessing) return;

    isProcessing = true;

    try {
        const match = await Match.findOne({
            matchId: "demo"
        });

        if (!match) return;

        // Synchronize lastSeq with the latest saved ball
        const latestBall = await Ball.findOne({
            matchId: match.matchId
        })
            .sort({ seq: -1 })
            .select("seq")
            .lean();

        if (latestBall && latestBall.seq > match.lastSeq) {
            console.log(
                `Synchronizing lastSeq from ${match.lastSeq} to ${latestBall.seq}`
            );

            match.lastSeq = latestBall.seq;
        }

        // Restart 10 seconds after match completion
        if (match.status === "completed") {
            const elapsed = match.completedAt
                ? Date.now() - match.completedAt.getTime()
                : 10000;

            if (elapsed >= 10000) {
                await restartMatch(match);
            }

            return;
        }

        const delivery = generateDelivery();

        const isLegal =
            delivery.extraType !== "wide" &&
            delivery.extraType !== "no-ball";

        match.runs += delivery.runs + delivery.extraRuns;

        if (delivery.wicket) {
            match.wickets += 1;
        }

        if (isLegal) {
            match.legalBalls += 1;
        }

        match.lastSeq += 1;

        // Capture the score before changing innings
        const commentaryContext = {
            battingTeam: match.battingTeam,
            runs: match.runs,
            wickets: match.wickets
        };

        // Save the delivery with instant fallback commentary
        const ball = await Ball.create({
            matchId: match.matchId,
            seq: match.lastSeq,
            innings: match.innings,
            legalBalls: match.legalBalls,
            ...delivery,
            commentary: fallbackCommentary(
                delivery,
                match.battingTeam
            )
        });

        console.log(
            `Ball ${ball.seq}: ${delivery.runs} runs, ` +
            `Wicket: ${delivery.wicket}, ` +
            `Extra: ${delivery.extraType}`
        );

        console.log(
            `${match.battingTeam}: ${match.runs}/${match.wickets}`
        );

        const inningsEnded =
            match.legalBalls >= 120 ||
            match.wickets >= 10;

        // First innings
        if (match.innings === 1 && inningsEnded) {
            match.firstInningsRuns = match.runs;

            match.innings = 2;
            match.battingTeam = match.teamB;

            match.runs = 0;
            match.wickets = 0;
            match.legalBalls = 0;

            console.log(
                `Second innings started. Target: ` +
                `${match.firstInningsRuns + 1}`
            );
        }

        // Second innings
        else if (match.innings === 2) {
            const target = match.firstInningsRuns + 1;

            if (match.runs >= target) {
                const wicketsLeft = 10 - match.wickets;

                match.result =
                    `${match.teamB} won by ` +
                    `${wicketsLeft} wickets`;

                match.status = "completed";
                match.completedAt = new Date();
            }

            else if (inningsEnded) {
                const difference =
                    match.firstInningsRuns - match.runs;

                if (difference === 0) {
                    match.result = "Match tied";
                } else {
                    match.result =
                        `${match.teamA} won by ` +
                        `${difference} runs`;
                }

                match.status = "completed";
                match.completedAt = new Date();
            }

            if (match.status === "completed") {
                console.log("Match completed:", match.result);
            }
        }

        // Save the updated scoreboard
        await match.save();

        // Broadcast the new ball and scoreboard
        broadcastBall(match.matchId, ball, match);

        // Settle predictions for this delivery
        await settlePredictions(match.matchId, ball.seq);

        // Generate AI commentary without blocking the simulator
        updateAICommentary(
            ball,
            delivery,
            commentaryContext
        );

    } catch (error) {
        console.error("Simulator error:", error.message);

    } finally {
        isProcessing = false;
    }
};

// Start the simulator
const startSimulator = () => {
    if (timer) return;

    timer = setInterval(() => {
        withMatchLock(simulateBall).catch(console.error);
    }, 3000);

    console.log("Live simulator started");
};

module.exports = startSimulator;