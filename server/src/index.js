const http = require("http");
const { initWebSocket } = require("./services/websocket");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const authRoutes = require("./routes/auth");
const matchRoutes = require("./routes/match");
const predictionRoutes = require("./routes/predictions");
const chatRoutes = require("./routes/chat");
const askRoutes = require("./routes/ask");
const initializeDemoMatch = require("./services/demoMatch");
const startSimulator = require("./services/simulator");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
    origin: "http://localhost:5173"
}));

app.use(express.json());

// Health check
app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/predictions", predictionRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/ask", askRoutes);

// Connect to MongoDB and start the server
mongoose.connect(process.env.MONGODB_URI)
    .then(async () => {
        console.log("MongoDB connected successfully");

        await initializeDemoMatch();
        const server = http.createServer(app);

initWebSocket(server);

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);

    startSimulator();
});


    })
    .catch((error) => {
        console.error("Startup error:", error.message);
    });