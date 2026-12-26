import { useEffect, useState } from "react";
import Auth from "./components/Auth";
import Predictions from "./components/Predictions";
import FanChat from "./components/FanChat";
import AskMatch from "./components/AskMatch";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
const WS_URL = `${API_URL.replace(/^http/, "ws")}/ws?matchId=demo&since=0`;

function App() {
    const [match, setMatch] = useState(null);
    const [balls, setBalls] = useState([]);
    const [user, setUser] = useState(null);
    const [connected, setConnected] = useState(false);
    const [error, setError] = useState("");

    // Fetch the current match
    useEffect(() => {
        const fetchMatch = async () => {
            try {
                const response = await fetch(
                    `${API_URL}/api/matches/demo`
                );

                if (!response.ok) {
                    throw new Error("Unable to load match");
                }

                const data = await response.json();
                setMatch(data.match || data);
            } catch (err) {
                setError(err.message);
            }
        };

        fetchMatch();
    }, []);

    // Restore the logged-in user
    useEffect(() => {
        const token = localStorage.getItem("token");

        if (!token) return;

        const fetchUser = async () => {
            try {
                const response = await fetch(
                    `${API_URL}/api/auth/me`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                );

                if (!response.ok) {
                    localStorage.removeItem("token");
                    return;
                }

                const data = await response.json();
                setUser(data.user || data);
            } catch (err) {
                console.error("Auth error:", err);
            }
        };

        fetchUser();
    }, []);

    // Connect to the live match WebSocket
    useEffect(() => {
        const socket = new WebSocket(WS_URL);

        socket.onopen = () => {
            setConnected(true);
        };

        socket.onclose = () => {
            setConnected(false);
        };

        socket.onerror = (err) => {
            console.error("WebSocket error:", err);
        };

        socket.onmessage = (event) => {
            try {
                const message = JSON.parse(event.data);

                if (message.type === "ball") {
                    const ball = message.ball || message.data;

                    if (ball) {
                        setBalls((previous) => {
                            const exists = previous.some(
                                (item) => item.seq === ball.seq
                            );

                            if (exists) return previous;

                            return [ball, ...previous].slice(0, 50);
                        });
                    }

                    if (message.match) {
                        setMatch(message.match);
                    }
                }

                if (message.type === "commentary_update") {
                    setBalls((previous) =>
                        previous.map((ball) =>
                            ball.seq === message.seq
                                ? {
                                      ...ball,
                                      commentary: message.commentary,
                                  }
                                : ball
                        )
                    );
                }
            } catch (err) {
                console.error("Message error:", err);
            }
        };

        return () => {
            socket.close();
        };
    }, []);

    const logout = () => {
        localStorage.removeItem("token");
        setUser(null);
    };

    const overs = match
        ? `${Math.floor((match.legalBalls || 0) / 6)}.${(match.legalBalls || 0) % 6}`
        : "0.0";

    return (
        <div className="app">
            <header className="navbar">
                <h1>Krikbuzz Live</h1>
                <span className="connection-status">
                    {connected ? "🟢 Live" : "🔴 Connecting"}
                </span>
            </header>

            <main className="main-content">
                {error && <p>{error}</p>}

                {match && (
                    <section className="scoreboard">
                        <h2>
                            {match.teamA} vs {match.teamB}
                        </h2>

                        <p>Batting: {match.battingTeam}</p>

                        <h1>
                            {match.runs}/{match.wickets}
                        </h1>

                        <p>Overs: {overs}</p>
                        <p>Innings: {match.innings}</p>
                        <p>Status: {match.status}</p>
                    </section>
                )}

                <section className="ball-feed">
                    <h2>Live Ball Feed</h2>

                    {balls.length === 0 ? (
                        <p>Waiting for deliveries...</p>
                    ) : (
                        balls.slice(0, 10).map((ball) => (
                            <div
                                className="ball-item"
                                key={ball.seq}
                            >
                                <strong>
                                    {ball.over}.{ball.ball}
                                </strong>
                                <p>
                                    {ball.commentary ||
                                        `${ball.runs ?? 0} runs`}
                                </p>
                            </div>
                        ))
                    )}
                </section>

                {/* Ask the Match — available to all visitors */}
                <AskMatch />

                {user ? (
                    <>
                        <section className="user-info">
                            <h3>Welcome, {user.name}</h3>
                            <button onClick={logout}>
                                Logout
                            </button>
                        </section>

                        <Predictions user={user} match={match} />
                        <FanChat user={user} />
                    </>
                ) : (
                    <Auth onLogin={setUser} />
                )}
            </main>
        </div>
    );
}

export default App;