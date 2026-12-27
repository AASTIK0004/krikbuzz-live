
# Krikbuzz Live — Architecture

## 1. System Overview

Krikbuzz Live is a real-time cricket match centre built using React, Express, WebSockets and MongoDB.

The backend simulates deliveries, updates the match state, settles predictions and broadcasts live updates to connected clients.

## 2. Architecture Diagram

```mermaid
flowchart TD
    A[React Frontend - Vercel] -->|REST API| B[Express Backend - Render]
    B <-->|WebSocket| A
    B --> C[MongoDB Atlas]
    B --> D[Match Simulator]
    D --> E[Prediction Settlement]
    D --> F[WebSocket Broadcast]
    F --> A
    B --> G[Gemini API]
```

## 3. Main Components

- React frontend: Displays the scoreboard, ball feed, predictions, leaderboard and chat.
- Express backend: Handles API requests and application logic.
- WebSocket server: Broadcasts real-time match updates.
- Match simulator: Generates deliveries and progresses through innings.
- MongoDB Atlas: Persists users, matches, deliveries, predictions and chat messages.
- Gemini integration: Generates match-related responses and commentary, with fallback responses when unavailable.

## 4. Data Model

| Entity | Purpose |
|---|---|
| User | Account details and prediction points |
| Match | Teams, innings, score, wickets and match state |
| Ball | Delivery sequence, runs, wickets and commentary |
| Prediction | User selection, delivery range, result and points |
| Chat | Fan messages and associated users |

## 5. Prediction Flow

1. A logged-in user selects a run range for the next three deliveries.
2. The backend stores the prediction and delivery sequence range.
3. The simulator processes new deliveries.
4. Completed predictions are evaluated.
5. Correct predictions earn points.
6. The leaderboard reflects the updated totals.

## 6. Deployment

- Frontend: Vercel
- Backend: Render
- Database: MongoDB Atlas
- AI: Gemini API

Environment variables provide deployment-specific configuration.

## 7. Design Trade-offs

- WebSockets provide live updates without continuous polling.
- MongoDB persistence preserves match and user data across restarts.
- A single backend service keeps the deployment simple for the hackathon.
- AI fallback responses keep the match centre usable when the external AI service is unavailable.
- A simulated match provides a consistent, repeatable demonstration without relying on an external live cricket feed.
