# Trai's Messenger

[![CI](https://github.com/darthjeditt/TraisMessengerApp/actions/workflows/ci.yml/badge.svg)](https://github.com/darthjeditt/TraisMessengerApp/actions/workflows/ci.yml)

A private, real-time chat app. React on the front, Express, Socket.IO and MongoDB on the back.

![Two people chatting, with an unread badge from a third](screenshot.png)

- Messages arrive instantly, with online status and unread badges
- Reconnects by itself and catches up on anything missed
- Works on phones and desktops

## How it works

```mermaid
sequenceDiagram
    participant A as Maya's browser
    participant S as Server
    participant B as Sam's browser
    A->>S: POST /api/chat/messages (with her token)
    S->>S: Check the token, save to MongoDB
    S-->>A: message, to Maya's room
    S-->>B: message, to Sam's room
```

Each user's live connections join a private room named after their id. A message goes to two rooms, the sender's and the receiver's, so nobody else ever receives it.

## Version 2

I first built this in 2023. Coming back to it, I found real problems and fixed them:

| Problem in version 1 | Fix |
|---|---|
| Every message was broadcast to every connected user | Messages go only to the two people in the conversation |
| Any logged-in user could fetch everyone's messages | You can only read conversations you are part of |
| The sender's id came from the request, so it could be faked | It comes from the login token |
| The web page never opened a live connection, so new messages needed a reload | It does now |
| User emails were public, and one endpoint returned password hashes | Neither leaves the server |
| Outdated packages with known vulnerabilities | Upgraded, moved to Vite, and checked in CI |

Each of the privacy fixes has a test.

## Run it

You need Node 22 or later and MongoDB. With Docker, `docker run -d -p 27017:27017 mongo:7` starts a database.

```bash
npm install
cp .env.example .env
node chatapp-backend/genSecret.js   # paste the result into .env as JWT_SECRET
npm start
```

In a second terminal:

```bash
cd chatapp-frontend
npm install
npm start
```

Open http://localhost:3000. To talk to yourself, sign up twice, using a private window for the second account.

Run the server tests with `npm test`. They use their own database.

## Limits

- The login token is kept in the browser's local storage. A secure cookie would be safer against injected scripts.
- Messages are stored as plain text, not end-to-end encrypted.
- It runs as one server. Running several would need Socket.IO's Redis adapter.
- The chat shows the latest 100 messages, with no way to load older ones yet.
