# Real-Time Multiplayer Quiz Buzzer System

A real-time web application built for KLE Technological University's Web Technology Laboratory, enabling quiz hosts and participants to join rooms, upload JSON question sets, and compete with synchronized buzzer locking and live scoring.

## Features
- **Host Controls:** Password-protected host view, auto-generated room codes and QR join links, host-only answers, and round controls (start, lock, reset, next question, end quiz).
- **Participant Experience:** Room-code / QR-link joining, low-latency buzzer presses, and duplicate-buzz prevention.
- **Live Scoring:** Scoring-enabled build (`buzzer-with-scoring`) updating team/player standings during rounds.
- **Quiz Upload:** JSON question upload support via Multer.

## Tech Stack
- **Backend & Real-Time:** Node.js, Express.js, Socket.IO
- **Uploads & State:** Multer, JavaScript `Map` / `Set` room & game state (`server/game.js`, `server/players.js`, `server/rooms.js`, `server/server.js`, `server.js`)
- **Frontend:** HTML5, CSS3, JavaScript (`public/`)

## Prerequisites
- [Node.js](https://nodejs.org/) (v18+ recommended) and `npm`

## Setup & Installation
1. Clone or extract the repository and open a terminal in the project folder:
   ```bash
   git clone [https://github.com/01fe25bcs231-sketch/Quiz_buzzer-team-.git](https://github.com/01fe25bcs231-sketch/Quiz_buzzer-team-.git)
   cd Quiz_buzzer-team-
