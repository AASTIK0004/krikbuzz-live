
# Krikbuzz Live

A real-time cricket match centre with a live scoreboard, ball-by-ball commentary, fan chat, run predictions, a leaderboard and an AI-powered Ask the Match feature.

## Live Demo

https://krikbuzz-live-green-three.vercel.app

## Features

- Live match simulator with automatic innings progression
- Real-time scoreboard and ball feed using WebSockets
- User signup and login with JWT authentication
- Predictions for the next three deliveries
- Automatic prediction settlement and leaderboard scoring
- Live fan chat
- Ask the Match using Gemini, with a fallback when AI is unavailable

## Tech Stack

- Frontend: React, Vite, CSS
- Backend: Node.js, Express, WebSockets
- Database: MongoDB Atlas, Mongoose
- Authentication: JWT, bcryptjs
- AI: Gemini API
- Deployment: Vercel (frontend), Render (backend)

## Local Setup

1. Clone the repository.
2. Install dependencies in both `client` and `server`.
3. Configure the backend environment variables.
4. Start the backend and frontend in separate terminals.

### Backend

```bash
cd server
npm install
npm run dev
```

### Frontend

```bash
cd client
npm install
npm run dev
```

## Environment Variables

Backend (`server/.env`):

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
GEMINI_API_KEY=your_gemini_api_key
FRONTEND_URL=http://localhost:5173
```

Frontend (`client/.env`):

```env
VITE_API_URL=http://localhost:5000
```

Never commit real credentials or `.env` files.

## Demo Access

Create an account using the signup form. Log in to submit predictions and send fan chat messages.

## Feature Status

| Feature | Status |
|---|---|
| Live simulator and scoreboard | Working |
| Authentication | Working |
| Fan chat | Working |
| Predictions and settlement | Working |
| Leaderboard | Working |
| Ask the Match | Working, with AI fallback |

## AI Usage Log

AI was used during development for coding guidance, debugging, deployment troubleshooting and documentation assistance.

The application also uses Gemini for match-related answers and commentary, with fallback responses when the AI service is unavailable.
