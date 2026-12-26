const { WebSocketServer, WebSocket } = require("ws");
const Ball = require("../models/Ball");

let wss;

function initWebSocket(server) {
    wss = new WebSocketServer({
        server,
        path: "/ws"
    });

    wss.on("connection", async (socket, req) => {
        try {
            const url = new URL(req.url, "http://localhost");
            const matchId = url.searchParams.get("matchId");
            const since = Number(url.searchParams.get("since") || 0);

            if (!matchId || !Number.isSafeInteger(since) || since < 0) {
                socket.close(1008, "Invalid parameters");
                return;
            }

            socket.matchId = matchId;
            socket.replaying = true;
            socket.pending = [];

            const balls = await Ball.find({
                matchId,
                seq: { $gt: since }
            }).sort({ seq: 1 }).lean();

            if (socket.readyState !== WebSocket.OPEN) return;

            socket.send(JSON.stringify({
                type: "replay",
                balls
            }));

            const lastSeq = balls.length
                ? balls[balls.length - 1].seq
                : since;

            socket.pending
                .filter(event => event.ball.seq > lastSeq)
                .sort((a, b) => a.ball.seq - b.ball.seq)
                .forEach(event => socket.send(JSON.stringify(event)));

            socket.pending = [];
            socket.replaying = false;

            console.log(`WebSocket connected: ${matchId}`);
        } catch (error) {
            console.error("WebSocket error:", error.message);
            socket.close(1011, "Server error");
        }
    });
}

function broadcastBall(matchId, ball, match) {
    if (!wss) return;

    const event = {
        type: "ball",
        ball,
        match
    };

    for (const socket of wss.clients) {
        if (
            socket.readyState === WebSocket.OPEN &&
            socket.matchId === matchId
        ) {
            if (socket.replaying) {
                socket.pending.push(event);
            } else {
                socket.send(JSON.stringify(event));
            }
        }
    }
}

function broadcastChat(matchId, chat) {
    if (!wss) return;

    const event = {
        type: "chat",
        chat
    };

    for (const socket of wss.clients) {
        if (
            socket.readyState === WebSocket.OPEN &&
            socket.matchId === matchId
        ) {
            socket.send(JSON.stringify(event));
        }
    }
}

// Send updated AI commentary to connected clients
function broadcastCommentary(matchId, seq, commentary) {
    if (!wss) return;

    const event = {
        type: "commentary_update",
        matchId,
        seq,
        commentary
    };

    for (const socket of wss.clients) {
        if (
            socket.readyState === WebSocket.OPEN &&
            socket.matchId === matchId
        ) {
            socket.send(JSON.stringify(event));
        }
    }
}

module.exports = {
    initWebSocket,
    broadcastBall,
    broadcastChat,
    broadcastCommentary
};