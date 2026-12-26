import { useEffect, useState } from "react";

const API = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

export default function Predictions() {
  const [message, setMessage] = useState("");
  const [predictions, setPredictions] = useState([]);
  const [leaders, setLeaders] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  async function loadResults() {
    const token = localStorage.getItem("token");

    const [myRes, boardRes] = await Promise.all([
      fetch(`${API}/api/predictions/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }),
      fetch(`${API}/api/predictions/leaderboard`),
    ]);

    if (!myRes.ok || !boardRes.ok) {
      throw new Error("Could not load predictions or leaderboard.");
    }

    const myData = await myRes.json();
    const boardData = await boardRes.json();

    // Backend returns arrays directly
    setPredictions(myData);
    setLeaders(boardData);
  }

  useEffect(() => {
    loadResults().catch((err) => {
      setMessage(err.message);
    });
  }, []);

  async function submitPrediction(bucket) {
    setSubmitting(true);
    setMessage("");

    try {
      const token = localStorage.getItem("token");

      const res = await fetch(`${API}/api/predictions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          matchId: "demo",
          predictedBucket: bucket,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Prediction failed.");
      }

      setMessage(data.message || "Prediction submitted");
      await loadResults();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="prediction-section">
      <h2>Predict runs in the next 3 deliveries</h2>

      <div className="prediction-buttons">
        {["0-5", "6-10", "11+"].map((bucket) => (
          <button
            key={bucket}
            disabled={submitting}
            onClick={() => submitPrediction(bucket)}
          >
            {bucket} runs
          </button>
        ))}
      </div>

      {message && <p>{message}</p>}

      <h3>My predictions</h3>

      {predictions.length === 0 ? (
        <p>No predictions yet.</p>
      ) : (
        <ul>
          {predictions.map((p) => (
            <li key={p._id}>
              {p.predictedBucket} runs — {p.status} —{" "}
              {p.points ?? 0} points
              <br />
              Delivery sequence: {p.startSeq} to {p.endSeq}
            </li>
          ))}
        </ul>
      )}

      <h3>Leaderboard</h3>

      {leaders.length === 0 ? (
        <p>No leaderboard entries yet.</p>
      ) : (
        <ol>
          {leaders.map((leader) => (
            <li key={leader.userId}>
              {leader.name} — {leader.totalPoints} points
              {" | "}
              Correct predictions: {leader.correctPredictions}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}