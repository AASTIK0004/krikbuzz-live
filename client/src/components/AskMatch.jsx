import { useState } from "react";
import "./AskMatch.css";

const API_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

function AskMatch() {
    const [question, setQuestion] = useState("");
    const [answer, setAnswer] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const askAI = async (e) => {
        e.preventDefault();

        if (!question.trim() || loading) return;

        setLoading(true);
        setError("");
        setAnswer("");

        try {
            const response = await fetch(
                `${API_URL}/api/ask/demo`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        question: question.trim(),
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to get an AI answer."
                );
            }

            setAnswer(data.answer);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="ask-match">
            <h2>Ask the Match</h2>

            <p className="ask-description">
                Ask AI about the live score, recent balls or match situation.
            </p>

            <form onSubmit={askAI} className="ask-form">
                <input
                    type="text"
                    placeholder="Ask a question about the match..."
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    maxLength={300}
                    disabled={loading}
                    required
                />

                <button
                    type="submit"
                    disabled={loading || !question.trim()}
                >
                    {loading ? "Thinking..." : "Ask AI"}
                </button>
            </form>

            {error && (
                <p className="ask-error">{error}</p>
            )}

            {answer && (
                <div className="ask-answer">
                    <h3>AI Answer</h3>
                    <p>
                        {answer
                            .replace(/\*\*/g, "")
                            .replace(/^\s*\*\s+/gm, "• ")}
                    </p>
                </div>
            )}
        </section>
    );
}

export default AskMatch;