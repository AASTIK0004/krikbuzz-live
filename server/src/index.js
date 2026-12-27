require("dotenv").config();

const http = require("http");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const { initWebSocket } = require("./services/websocket");
const authRoutes = require("./routes/auth");
const matchRoutes = require("./routes/match");
const predictionRoutes = require("./routes/predictions");
const chatRoutes = require("./routes/chat");
const askRoutes = require("./routes/ask");
const initializeDemoMatch = require("./services/demoMatch");
const startSimulator = require("./services/simulator");

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = [
    "http://localhost:5173",
    process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
    origin: allowedOrigins
}));

app.use(express.json());

app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/predictions", predictionRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/ask", askRoutes);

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