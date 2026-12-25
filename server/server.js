const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const os = require("os");
const QRCode = require("qrcode");
const multer = require("multer");

const PlayerManager = require("./players");
const RoomManager = require("./rooms");
const GameManager = require("./game");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = 3000;
const HOST_PASSWORD = "quiz123";

// ==================================================
// MIDDLEWARE
// ==================================================

app.use(express.json());

app.use(
    express.static(
        path.join(__dirname, "..", "public")
    )
);

// ==================================================
// MANAGERS
// ==================================================

const playerManager = new PlayerManager();
const roomManager = new RoomManager();

const gameManagers = new Map();
const quizzes = new Map();

// ==================================================
// FILE UPLOAD
// ==================================================

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

// ==================================================
// GET LOCAL IP
// ==================================================

function getLocalIPAddress() {

    const interfaces =
        os.networkInterfaces();

    for (
        const name of Object.keys(interfaces)
    ) {

        for (
            const net of interfaces[name]
        ) {

            if (
                net.family === "IPv4" &&
                !net.internal
            ) {
                return net.address;
            }
        }
    }

    return "localhost";
}

// ==================================================
// GENERATE ROOM CODE
// ==================================================

function generateRoomCode() {

    const characters =
        "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    let code = "";

    for (let i = 0; i < 6; i++) {

        code += characters.charAt(
            Math.floor(
                Math.random() *
                characters.length
            )
        );
    }

    return code;
}

// ==================================================
// CREATE ROOM
// ==================================================

function createUniqueRoom(hostSocketId) {

    let roomId;

    do {

        roomId =
            generateRoomCode();

    } while (
        roomManager.getRoom(roomId)
    );

    roomManager.createRoom(
        roomId,
        hostSocketId
    );

    gameManagers.set(
        roomId,
        new GameManager()
    );

    return roomId;
}

// ==================================================
// REMOVE ANSWER FROM PARTICIPANT QUESTION
// ==================================================

function publicQuestion(question) {

    if (!question) {
        return null;
    }

    const cleanQuestion = {
        ...question
    };

    delete cleanQuestion.answer;
    delete cleanQuestion.correctAnswer;

    return cleanQuestion;
}

// ==================================================
// SEND COMPLETE ROOM STATE
// (Scores stay hidden from participants until endQuiz)
// ==================================================

function sendRoomState(roomId) {

    const room =
        roomManager.getRoom(roomId);

    const game =
        gameManagers.get(roomId);

    if (!room || !game) {
        return;
    }

    const roomPlayers =
        playerManager
            .getAllPlayers()
            .filter(player =>
                room.players.has(
                    String(
                        player.playerNumber
                    )
                )
            );

    const publicPlayers =
        roomPlayers.map(player => ({
            playerNumber:
                player.playerNumber,

            connected:
                player.connected
        }));

    const hostPlayers =
        roomPlayers.map(player => ({
            playerNumber:
                player.playerNumber,

            connected:
                player.connected,

            score:
                player.score || 0
        }));

    const gameState =
        game.getState();

    // Never send the answer to participants
    if (gameState.currentQuestion) {

        gameState.currentQuestion =
            publicQuestion(
                gameState.currentQuestion
            );
    }

    // Send scoreless state to everyone in the room (participants)
    io.to(roomId).emit(
        "roomState",
        {
            players: publicPlayers,
            game: gameState
        }
    );

    // Send live scores privately ONLY to the host socket
    if (room.hostSocketId) {
        io.to(room.hostSocketId).emit(
            "hostScoresUpdate",
            {
                players: hostPlayers
            }
        );
    }
}

// ==================================================
// QUIZ UPLOAD
// ==================================================

app.post(
    "/api/upload-quiz",
    upload.single("quiz"),
    (req, res) => {

        try {

            if (!req.file) {

                return res.status(400).json({
                    success: false,
                    message:
                        "Please select a quiz file."
                });
            }

            const roomId =
                String(
                    req.body.roomId || ""
                )
                .trim()
                .toUpperCase();

            if (!roomId) {

                return res.status(400).json({
                    success: false,
                    message:
                        "Room ID is missing."
                });
            }

            const room =
                roomManager.getRoom(roomId);

            if (!room) {

                return res.status(404).json({
                    success: false,
                    message:
                        "Quiz room not found."
                });
            }

            const fileText =
                req.file.buffer.toString(
                    "utf8"
                );

            let quiz;

            try {

                quiz =
                    JSON.parse(fileText);

            } catch (error) {

                return res.status(400).json({
                    success: false,
                    message:
                        "Invalid JSON file. Please check your quiz file."
                });
            }

            let questions;

            if (Array.isArray(quiz)) {

                questions = quiz;

            } else if (
                quiz &&
                Array.isArray(
                    quiz.questions
                )
            ) {

                questions =
                    quiz.questions;

            } else {

                return res.status(400).json({
                    success: false,
                    message:
                        'Quiz file must contain a "questions" array.'
                });
            }

            if (
                questions.length === 0
            ) {

                return res.status(400).json({
                    success: false,
                    message:
                        "The quiz does not contain any questions."
                });
            }

            // Validate questions
            for (
                let i = 0;
                i < questions.length;
                i++
            ) {

                const question =
                    questions[i];

                if (
                    !question ||
                    typeof question !==
                        "object"
                ) {

                    return res.status(400).json({
                        success: false,
                        message:
                            `Question ${i + 1} is invalid.`
                    });
                }

                const text =
                    question.question ??
                    question.text;

                if (
                    typeof text !==
                        "string" ||
                    text.trim() === ""
                ) {

                    return res.status(400).json({
                        success: false,
                        message:
                            `Question ${i + 1} has no question text.`
                    });
                }
            }

            // Save quiz
            quizzes.set(
                roomId,
                {
                    questions:
                        questions,

                    fileName:
                        req.file.originalname
                }
            );

            // Reset game & scores for fresh quiz
            const game =
                gameManagers.get(roomId);

            if (game) {

                game.questionNumber = 0;
                game.currentQuestion = null;
                game.buzzOrder = [];
                game.roundActive = false;
                game.buzzerLocked = true;
            }

            for (const playerNumber of room.players) {
                const p = playerManager.getPlayer(playerNumber);
                if (p) p.score = 0;
            }

            sendRoomState(roomId);

            return res.json({
                success: true,
                message:
                    "Quiz uploaded successfully.",
                fileName:
                    req.file.originalname,
                questionCount:
                    questions.length
            });

        } catch (error) {

            console.error(
                "Quiz upload error:",
                error
            );

            return res.status(500).json({
                success: false,
                message:
                    "Something went wrong while uploading the quiz."
            });
        }
    }
);

// ==================================================
// SOCKET.IO
// ==================================================

io.on(
    "connection",
    socket => {

        console.log(
            "Client connected:",
            socket.id
        );

        // ==================================================
        // HOST LOGIN
        // ==================================================

        socket.on(
            "hostLogin",
            async ({ password }) => {

                if (
                    password !==
                    HOST_PASSWORD
                ) {

                    socket.emit(
                        "hostLoginResult",
                        {
                            success: false,
                            message:
                                "Incorrect host password."
                        }
                    );

                    return;
                }

                const roomId =
                    createUniqueRoom(
                        socket.id
                    );

                socket.join(roomId);

                socket.data.role =
                    "host";

                socket.data.roomId =
                    roomId;

                const ip =
                    getLocalIPAddress();

                const participantURL =
                    `http://${ip}:${PORT}/participant/?room=${roomId}`;

                let qrCode = "";

                try {

                    qrCode =
                        await QRCode.toDataURL(
                            participantURL
                        );

                } catch (error) {

                    console.error(
                        "QR error:",
                        error
                    );
                }

                socket.emit(
                    "hostLoginResult",
                    {
                        success: true,
                        roomId:
                            roomId,
                        participantURL:
                            participantURL,
                        qrCode:
                            qrCode
                    }
                );

                sendRoomState(
                    roomId
                );
            }
        );

        // ==================================================
        // PLAYER JOIN
        // ==================================================

        socket.on(
            "joinRoom",
            ({
                roomId,
                playerNumber
            }) => {

                const cleanRoomId =
                    String(
                        roomId || ""
                    )
                    .trim()
                    .toUpperCase();

                const player =
                    String(
                        playerNumber ?? ""
                    )
                    .trim();

                if (!cleanRoomId) {

                    socket.emit(
                        "joinResult",
                        {
                            success: false,
                            message:
                                "Room code is required."
                        }
                    );

                    return;
                }

                if (!player) {

                    socket.emit(
                        "joinResult",
                        {
                            success: false,
                            message:
                                "Player number is required."
                        }
                    );

                    return;
                }

                const room =
                    roomManager.getRoom(
                        cleanRoomId
                    );

                if (!room) {

                    socket.emit(
                        "joinResult",
                        {
                            success: false,
                            message:
                                "Quiz room not found."
                        }
                    );

                    return;
                }

                const existing =
                    playerManager.getPlayer(
                        player
                    );

                if (
                    existing &&
                    existing.connected
                ) {

                    socket.emit(
                        "joinResult",
                        {
                            success: false,
                            message:
                                `Player ${player} is already connected.`
                        }
                    );

                    return;
                }

                let result;

                if (existing) {

                    result =
                        playerManager.reconnectPlayer(
                            player,
                            socket.id
                        );

                } else {

                    result =
                        playerManager.addPlayer(
                            player,
                            socket.id
                        );
                }

                if (!result.success) {

                    socket.emit(
                        "joinResult",
                        result
                    );

                    return;
                }

                roomManager.addPlayer(
                    cleanRoomId,
                    player
                );

                socket.join(
                    cleanRoomId
                );

                socket.data.role =
                    "player";

                socket.data.roomId =
                    cleanRoomId;

                socket.data.playerNumber =
                    player;

                socket.emit(
                    "joinResult",
                    {
                        success: true,
                        roomId:
                            cleanRoomId,
                        playerNumber:
                            player
                    }
                );

                console.log(
                    `Player ${player} joined room ${cleanRoomId}`
                );

                sendRoomState(
                    cleanRoomId
                );
            }
        );

        // ==================================================
        // START QUESTION
        // ==================================================

        socket.on(
            "startQuestion",
            ({ roomId }) => {

                if (
                    !roomManager.isHost(
                        roomId,
                        socket.id
                    )
                ) {
                    return;
                }

                const quiz =
                    quizzes.get(roomId);

                if (!quiz) {

                    socket.emit(
                        "hostError",
                        {
                            message:
                                "Please upload a quiz first."
                        }
                    );

                    return;
                }

                const game =
                    gameManagers.get(
                        roomId
                    );

                if (!game) {
                    return;
                }

                const question =
                    quiz.questions[0];

                game.startQuestion(
                    question
                );

                // Send correct answer ONLY to host
                socket.emit("hostAnswer", {
                    questionNumber: game.questionNumber,
                    answer:
                        question.correctAnswer ??
                        question.answer ??
                        null
                });

                sendRoomState(
                    roomId
                );
            }
        );

        // ==================================================
        // AWARD SCORE (HOST ONLY - 1 TO 5 POINTS)
        // Silent to participants until END QUIZ
        // ==================================================

        socket.on(
            "awardScore",
            ({ roomId, playerNumber, points }) => {

                if (
                    !roomManager.isHost(
                        roomId,
                        socket.id
                    )
                ) {
                    return;
                }

                const room =
                    roomManager.getRoom(
                        roomId
                    );

                if (
                    !room ||
                    !room.players.has(
                        String(playerNumber)
                    )
                ) {

                    socket.emit(
                        "hostError",
                        {
                            message:
                                `Player ${playerNumber} is not in this room.`
                        }
                    );

                    return;
                }

                const result =
                    playerManager.awardScore(
                        playerNumber,
                        points
                    );

                if (!result.success) {

                    socket.emit(
                        "hostError",
                        {
                            message:
                                result.message
                        }
                    );

                    return;
                }

                // Confirm privately to host only
                socket.emit(
                    "scoreAwarded",
                    result
                );

                // Update host's private scoreboard without revealing to participants
                sendRoomState(
                    roomId
                );
            }
        );

        // ==================================================
        // BUZZ
        // ==================================================

        socket.on(
            "buzz",
            ({ roomId }) => {

                if (
                    socket.data.role !==
                    "player"
                ) {
                    return;
                }

                if (
                    socket.data.roomId !==
                    roomId
                ) {
                    return;
                }

                const playerNumber =
                    socket.data.playerNumber;

                const player =
                    playerManager.getPlayer(
                        playerNumber
                    );

                if (
                    !player ||
                    !player.connected ||
                    player.socketId !==
                        socket.id
                ) {
                    return;
                }

                const game =
                    gameManagers.get(
                        roomId
                    );

                if (!game) {
                    return;
                }

                const result =
                    game.buzz(
                        playerNumber
                    );

                if (result.success) {

                    io.to(roomId).emit(
                        "buzzResult",
                        result
                    );

                    sendRoomState(
                        roomId
                    );

                } else {

                    socket.emit(
                        "buzzRejected",
                        result
                    );
                }
            }
        );

        // ==================================================
        // LOCK BUZZERS
        // ==================================================

        socket.on(
            "lockBuzzers",
            ({ roomId }) => {

                if (
                    !roomManager.isHost(
                        roomId,
                        socket.id
                    )
                ) {
                    return;
                }

                const game =
                    gameManagers.get(
                        roomId
                    );

                if (!game) {
                    return;
                }

                game.lockBuzzer();

                io.to(roomId).emit(
                    "buzzersLocked"
                );

                sendRoomState(
                    roomId
                );
            }
        );

        // ==================================================
        // RESET ROUND
        // ==================================================

        socket.on(
            "resetRound",
            ({ roomId }) => {

                if (
                    !roomManager.isHost(
                        roomId,
                        socket.id
                    )
                ) {
                    return;
                }

                const game =
                    gameManagers.get(
                        roomId
                    );

                if (!game) {
                    return;
                }

                game.resetRound();

                io.to(roomId).emit(
                    "roundReset"
                );

                sendRoomState(
                    roomId
                );
            }
        );

        // ==================================================
        // NEXT QUESTION
        // ==================================================

        socket.on(
            "nextQuestion",
            ({ roomId }) => {

                if (
                    !roomManager.isHost(
                        roomId,
                        socket.id
                    )
                ) {
                    return;
                }

                const quiz =
                    quizzes.get(roomId);

                if (!quiz) {

                    socket.emit(
                        "hostError",
                        {
                            message:
                                "Please upload a quiz first."
                        }
                    );

                    return;
                }

                const game =
                    gameManagers.get(
                        roomId
                    );

                if (!game) {
                    return;
                }

                const nextNumber =
                    game.questionNumber + 1;

                if (
                    nextNumber >
                    quiz.questions.length
                ) {

                    socket.emit(
                        "hostError",
                        {
                            message:
                                "There are no more questions."
                        }
                    );

                    return;
                }

                const question =
                    quiz.questions[
                        nextNumber - 1
                    ];

                game.nextQuestion(
                    question
                );

                // Send correct answer ONLY to host
                socket.emit("hostAnswer", {
                    questionNumber: game.questionNumber,
                    answer:
                        question.correctAnswer ??
                        question.answer ??
                        null
                });

                io.to(roomId).emit(
                    "nextQuestion"
                );

                sendRoomState(
                    roomId
                );
            }
        );

        // ==================================================
        // END QUIZ (REVEAL FINAL SCORES TO ALL PARTICIPANTS)
        // ==================================================

        socket.on(
            "endQuiz",
            ({ roomId }) => {

                if (
                    !roomManager.isHost(
                        roomId,
                        socket.id
                    )
                ) {
                    return;
                }

                const room =
                    roomManager.getRoom(
                        roomId
                    );

                const game =
                    gameManagers.get(
                        roomId
                    );

                if (!room || !game) {
                    return;
                }

                game.endRound();

                const finalLeaderboard =
                    playerManager
                        .getAllPlayers()
                        .filter(player =>
                            room.players.has(
                                String(
                                    player.playerNumber
                                )
                            )
                        )
                        .map(player => ({
                            playerNumber:
                                player.playerNumber,
                            score:
                                player.score || 0
                        }))
                        .sort((a, b) => b.score - a.score);

                io.to(roomId).emit(
                    "quizEnded",
                    {
                        leaderboard:
                            finalLeaderboard
                    }
                );

                sendRoomState(
                    roomId
                );
            }
        );

        // ==================================================
        // DISCONNECT
        // ==================================================

        socket.on(
            "disconnect",
            () => {

                console.log(
                    "Client disconnected:",
                    socket.id
                );

                const role =
                    socket.data.role;

                const roomId =
                    socket.data.roomId;

                if (!roomId) {
                    return;
                }

                if (
                    role === "player"
                ) {

                    playerManager.removePlayer(
                        socket.data.playerNumber,
                        socket.id
                    );

                    sendRoomState(
                        roomId
                    );

                } else if (
                    role === "host"
                ) {

                    io.to(roomId).emit(
                        "hostDisconnected"
                    );
                }
            }
        );
    }
);

// ==================================================
// START SERVER
// ==================================================

server.listen(
    PORT,
    "0.0.0.0",
    () => {

        const ip =
            getLocalIPAddress();

        console.log("");
        console.log(
            "======================================"
        );
        console.log(
            "       QUIZ BUZZER SERVER"
        );
        console.log(
            "======================================"
        );
        console.log(
            `Host:    http://localhost:${PORT}/host/`
        );
        console.log(
            `Network: http://${ip}:${PORT}/host/`
        );
        console.log(
            "======================================"
        );
        console.log("");
    }
);
