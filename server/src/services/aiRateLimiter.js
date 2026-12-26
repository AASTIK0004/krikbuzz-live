const AI_INTERVAL_MS = 5000;

let nextAIRequestAt = 0;
let userWaiting = false;

const canMakeAIRequest = () => {
    const now = Date.now();

    if (userWaiting || now < nextAIRequestAt) {
        return false;
    }

    nextAIRequestAt = now + AI_INTERVAL_MS;
    return true;
};

const pauseAIRequests = (durationMs = 60000) => {
    nextAIRequestAt = Math.max(
        nextAIRequestAt,
        Date.now() + durationMs
    );
};

const getRetryAfterSeconds = () => {
    return Math.max(
        0,
        Math.ceil((nextAIRequestAt - Date.now()) / 1000)
    );
};

// Give a fan question priority over background commentary.
const reserveUserAIRequest = async () => {
    const waitMs = Math.max(0, nextAIRequestAt - Date.now());

    // Don't queue multiple questions or wait through a quota pause.
    if (userWaiting || waitMs > AI_INTERVAL_MS) {
        return false;
    }

    userWaiting = true;

    try {
        if (waitMs > 0) {
            await new Promise((resolve) => setTimeout(resolve, waitMs));
        }

        // A quota error may have extended the pause while waiting.
        if (Date.now() < nextAIRequestAt) {
            return false;
        }

        nextAIRequestAt = Date.now() + AI_INTERVAL_MS;
        return true;
    } finally {
        userWaiting = false;
    }
};

module.exports = {
    canMakeAIRequest,
    pauseAIRequests,
    getRetryAfterSeconds,
    reserveUserAIRequest
};