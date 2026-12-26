// Lightweight local moderation for the live cricket chat.
// This demo filter does not call Gemini.

async function moderateChat(message) {
    const text = message.trim().toLowerCase();

    const blockedPatterns = [
        /\bkill you\b/i,
        /\bkill yourself\b/i,
        /\bi will hurt you\b/i,
        /\b(fuck|fucking|motherfucker)\b/i,
        /\b(buy now|click here to win)\b/i
    ];

    if (blockedPatterns.some(pattern => pattern.test(text))) {
        return {
            allowed: false,
            reason: "Message contains prohibited content."
        };
    }

    // Basic spam check for excessive repeated characters.
    if (/(.)\1{9,}/u.test(text)) {
        return {
            allowed: false,
            reason: "Repetitive spam detected."
        };
    }

    return {
        allowed: true,
        reason: "Passed local moderation."
    };
}

module.exports = { moderateChat };