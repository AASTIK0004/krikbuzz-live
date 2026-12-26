import { useEffect, useState } from "react";

const API = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const WS_URL = `${API.replace(/^http/, "ws")}/ws?matchId=demo&since=0`;

export default function FanChat() {
  const [chats, setChats] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  function addChat(chat) {
    if (!chat?._id) return;

    setChats((prev) => {
      if (prev.some((item) => item._id === chat._id)) {
        return prev;
      }

      return [...prev, chat].slice(-50);
    });
  }

  useEffect(() => {
    let active = true;

    async function loadChats() {
      try {
        const res = await fetch(`${API}/api/chat/demo`);
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.message || "Could not load chat.");
        }

        if (active) {
          setChats((prev) => {
            const history = data.chats || [];
            const ids = new Set(history.map((chat) => chat._id));

            return [
              ...history,
              ...prev.filter((chat) => !ids.has(chat._id)),
            ].slice(-50);
          });
        }
      } catch (err) {
        if (active) setError(err.message);
      }
    }

    const socket = new WebSocket(WS_URL);

    socket.onopen = loadChats;

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === "chat" && data.chat) {
          addChat(data.chat);
        }
      } catch (err) {
        console.error("Chat WebSocket error:", err);
      }
    };

    socket.onerror = () => {
      if (active) setError("Live chat connection failed.");
    };

    return () => {
      active = false;
      socket.close();
    };
  }, []);

  async function sendMessage(e) {
    e.preventDefault();

    const text = message.trim();
    if (!text || sending) return;

    setSending(true);
    setError("");

    try {
      const token = localStorage.getItem("token");

      const res = await fetch(`${API}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          matchId: "demo",
          message: text,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Could not send message.");
      }

      addChat(data.chat);
      setMessage("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="fan-chat">
      <h2>Live Fan Chat</h2>

      <div style={{ maxHeight: "300px", overflowY: "auto" }}>
        {chats.length === 0 ? (
          <p>No messages yet.</p>
        ) : (
          chats.map((chat) => (
            <p key={chat._id}>
              <strong>{chat.userId?.name || "Fan"}:</strong>{" "}
              {chat.message}
            </p>
          ))
        )}
      </div>

      <form onSubmit={sendMessage}>
        <input
          placeholder="Type your message..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={300}
          required
        />

        <button type="submit" disabled={sending || !message.trim()}>
          {sending ? "Sending..." : "Send"}
        </button>
      </form>

      {error && <p>{error}</p>}
    </section>
  );
}