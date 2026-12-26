const { GoogleGenAI } = require("@google/genai");

const {
    canMakeAIRequest,
    pauseAIRequests
} = require("./aiRateLimiter");

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

// Instant fallback commentary
const fallbackCommentary = (delivery, battingTeam) => {
    if (delivery.wicket) {
        return `WICKET! ${battingTeam} lose a batter!`;
    }

    if (delivery.extraType === "wide") {
        return "Wide ball! An extra run added.";
    }

    if (delivery.extraType === "no-ball") {
        return "No-ball! An extra run added.";
    }

    switch (Number(delivery.runs)) {
        case 0:
            return "Dot ball! No run taken.";

        case 1:
            return "They take a single.";

        case 2:
            return "They come back for two.";

        case 3:
            return "Three runs taken!";

        case 4:
            return "FOUR! A boundary for the batting side.";

        case 6:
            return "SIX! A huge hit over the boundary.";

        default:
            return `${delivery.runs} runs scored.`;
    }
};

// Generate AI commentary
const generateCommentary = async (delivery, context) => {
    const fallback = fallbackCommentary(
        delivery,
        context.battingTeam
    );

    const runs = Number(delivery.runs || 0);
    const extraRuns = Number(delivery.extraRuns || 0);
    const wicket = Boolean(delivery.wicket);
    const extraType = delivery.extraType || "none";

    // Use fallback if the shared AI slot is unavailable
    
        return fallback;
    

    try {
        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",

            contents: `
You are a live cricket commentator.

DELIVERY FACTS:
Batting team: ${context.battingTeam}
Updated score: ${context.runs}/${context.wickets}
Runs off the bat: ${runs}
Wicket: ${wicket}
Extra type: ${extraType}
Extra runs: ${extraRuns}

RULES:
- Describe the exact runs scored.
- Mention a wicket if wicket is true.
- Mention a wide or no-ball if applicable.
- Only describe a dot ball when runs and extra runs
  are zero and no wicket has fallen.
- Do not invent player names, shots or dismissal types.
- Use the updated score exactly as provided.

Write one short commentary sentence.
Maximum 20 words.
Return only the commentary.
`,

            config: {
                maxOutputTokens: 100,
                temperature: 0.2,
                abortSignal: AbortSignal.timeout(8000)
            }
        });

        const commentary = response.text?.trim();

        if (!commentary) {
            return fallback;
        }

        const lower = commentary.toLowerCase();

        // Reject incorrect dot-ball descriptions
        if (
            (runs > 0 || extraRuns > 0 || wicket) &&
            /dot ball|no runs?|no run taken/.test(lower)
        ) {
            return fallback;
        }

        // Reject incorrect six descriptions
        if (
            runs !== 6 &&
            /\bsix\b|\bmaximum\b/.test(lower)
        ) {
            return fallback;
        }

        // Reject incorrect four descriptions
        if (
            runs !== 4 &&
            /\bfour\b|\bboundary\b/.test(lower)
        ) {
            return fallback;
        }

        return commentary;

    } catch (error) {
        if (Number(error.status) === 429) {
            pauseAIRequests();

            console.warn(
                "Gemini quota reached. AI paused for 60 seconds."
            );
        } else {
            console.error(
                "Commentary AI error:",
                error.message
            );
        }

        return fallback;
    }
};

module.exports = {
    fallbackCommentary,
    generateCommentary
};