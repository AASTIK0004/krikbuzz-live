const Match = require("../models/Match");

const initializeDemoMatch = async () => {
    try {
        const match = await Match.findOneAndUpdate(
            { matchId: "demo" },
            {
                $setOnInsert: {
                    matchId: "demo",
                    teamA: "India",
                    teamB: "Australia",
                    battingTeam: "India",
                    innings: 1,
                    runs: 0,
                    wickets: 0,
                    legalBalls: 0,
                    lastSeq: 0,
                    status: "live"
                }
            },
            {
                upsert: true,
                 returnDocument: "after"
            }
        );

        console.log("Demo match ready:", match.matchId);

    } catch (error) {
        console.error("Demo match initialization failed:", error.message);
        throw error;
    }
};

module.exports = initializeDemoMatch;