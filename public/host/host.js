const socket = io();

// ==================================================
// ELEMENTS
// ==================================================

const loginScreen =
    document.getElementById("loginScreen");

const dashboard =
    document.getElementById("dashboard");

const hostPassword =
    document.getElementById("hostPassword");

const loginButton =
    document.getElementById("loginButton");

const loginMessage =
    document.getElementById("loginMessage");

const connectionStatus =
    document.getElementById("connectionStatus");

const statusLight =
    document.getElementById("statusLight");

const statusText =
    document.getElementById("statusText");

const roomCodeElement =
    document.getElementById("roomCode");

const qrCode =
    document.getElementById("qrCode");

const joinURL =
    document.getElementById("joinURL");

const quizFile =
    document.getElementById("quizFile");

const chooseQuizButton =
    document.getElementById("chooseQuizButton");

const uploadQuizButton =
    document.getElementById("uploadQuizButton");

const selectedQuizName =
    document.getElementById("selectedQuizName");

const quizMessage =
    document.getElementById("quizMessage");

const quizStatus =
    document.getElementById("quizStatus");

const totalQuestions =
    document.getElementById("totalQuestions");

const hostQuestionDisplay =
    document.getElementById(
        "hostQuestionDisplay"
    );

const hostQuestionText =
    document.getElementById(
        "hostQuestionText"
    );

const correctAnswerDisplay =
    document.getElementById(
        "correctAnswerDisplay"
    );

const hostQuestionOptions =
    document.getElementById(
        "hostQuestionOptions"
    );

const hostQuestionImage =
    document.getElementById(
        "hostQuestionImage"
    );

const questionNumber =
    document.getElementById(
        "questionNumber"
    );

const buzzerState =
    document.getElementById(
        "buzzerState"
    );

const firstBuzzer =
    document.getElementById(
        "firstBuzzer"
    );

const firstBuzzerStatus =
    document.getElementById(
        "firstBuzzerStatus"
    );

const buzzOrder =
    document.getElementById(
        "buzzOrder"
    );

const buzzCount =
    document.getElementById(
        "buzzCount"
    );

const scorePlayerSelect =
    document.getElementById(
        "scorePlayerSelect"
    );

const pointButtons =
    document.querySelectorAll(
        ".pointBtn"
    );

const scoreFeedback =
    document.getElementById(
        "scoreFeedback"
    );

const playerGrid =
    document.getElementById(
        "playerGrid"
    );

const onlineCount =
    document.getElementById(
        "onlineCount"
    );

const startQuestionButton =
    document.getElementById(
        "startQuestionButton"
    );

const lockButton =
    document.getElementById(
        "lockButton"
    );

const resetButton =
    document.getElementById(
        "resetButton"
    );

const nextQuestionButton =
    document.getElementById(
        "nextQuestionButton"
    );

const endQuizButton =
    document.getElementById(
        "endQuizButton"
    );


// ==================================================
// STATE
// ==================================================

let roomId = null;
let quizUploaded = false;
let hostPlayerScores = new Map();


// ==================================================
// CONNECTION
// ==================================================

function setConnectionStatus(
    connected
) {

    if (connected) {

        connectionStatus.classList
            .remove("disconnected");

        connectionStatus.classList
            .add("connected");

        statusLight.classList
            .remove("disconnected");

        statusLight.classList
            .add("connected");

        statusText.textContent =
            "CONNECTED";

    } else {

        connectionStatus.classList
            .remove("connected");

        connectionStatus.classList
            .add("disconnected");

        statusLight.classList
            .remove("connected");

        statusLight.classList
            .add("disconnected");

        statusText.textContent =
            "DISCONNECTED";
    }
}


socket.on(
    "connect",
    () => {

        setConnectionStatus(true);

    }
);


socket.on(
    "disconnect",
    () => {

        setConnectionStatus(false);

    }
);


// ==================================================
// LOGIN
// ==================================================

loginButton.addEventListener(
    "click",
    () => {

        const password =
            hostPassword.value.trim();

        if (!password) {

            loginMessage.textContent =
                "Enter the host password.";

            return;
        }

        loginMessage.textContent =
            "Logging in...";

        socket.emit(
            "hostLogin",
            {
                password: password
            }
        );
    }
);


hostPassword.addEventListener(
    "keydown",
    event => {

        if (event.key === "Enter") {

            loginButton.click();

        }
    }
);


// ==================================================
// LOGIN RESULT
// ==================================================

socket.on(
    "hostLoginResult",
    data => {

        if (!data.success) {

            loginMessage.textContent =
                data.message ||
                "Login failed.";

            return;
        }

        roomId =
            data.roomId;

        loginScreen.style.display =
            "none";

        dashboard.style.display =
            "block";

        roomCodeElement.textContent =
            roomId;

        if (data.qrCode) {

            qrCode.src =
                data.qrCode;
        }

        if (data.participantURL) {

            joinURL.textContent =
                data.participantURL;
        }

        quizUploaded =
            false;

        startQuestionButton.disabled =
            true;

        nextQuestionButton.disabled =
            true;

        lockButton.disabled =
            true;

        resetButton.disabled =
            true;

        quizStatus.textContent =
            "NO QUIZ LOADED";
    }
);


// ==================================================
// CHOOSE FILE
// ==================================================

chooseQuizButton.addEventListener(
    "click",
    () => {

        quizFile.click();

    }
);


quizFile.addEventListener(
    "change",
    () => {

        if (!quizFile.files.length) {

            selectedQuizName.textContent =
                "No quiz file selected.";

            uploadQuizButton.disabled =
                false;

            return;
        }

        const file =
            quizFile.files[0];

        selectedQuizName.textContent =
            `Selected: ${file.name}`;

        quizMessage.textContent =
            "Ready to upload.";
    }
);


// ==================================================
// UPLOAD QUIZ
// ==================================================

uploadQuizButton.addEventListener(
    "click",
    async () => {

        if (!quizFile.files.length) {

            quizMessage.textContent =
                "Choose a quiz file first.";

            return;
        }

        if (!roomId) {

            quizMessage.textContent =
                "Room ID is missing.";

            return;
        }

        const file =
            quizFile.files[0];

        uploadQuizButton.disabled =
            true;

        quizMessage.textContent =
            "Uploading quiz...";

        const formData =
            new FormData();

        formData.append(
            "quiz",
            file
        );

        // IMPORTANT:
        // Send room ID with quiz.
        formData.append(
            "roomId",
            roomId
        );

        try {

            const response =
                await fetch(
                    "/api/upload-quiz",
                    {
                        method: "POST",
                        body: formData
                    }
                );

            const data =
                await response.json();

            if (
                !response.ok ||
                !data.success
            ) {

                throw new Error(
                    data.message ||
                    "Quiz upload failed."
                );
            }

            quizUploaded =
                true;

            quizStatus.textContent =
                `QUIZ UPLOADED — ${data.questionCount} QUESTIONS`;

            selectedQuizName.textContent =
                `Uploaded: ${file.name}`;

            quizMessage.textContent =
                `Quiz uploaded successfully. ${data.questionCount} questions loaded.`;

            totalQuestions.textContent =
                data.questionCount;

            // NOW START IS ENABLED
            startQuestionButton.disabled =
                false;

            // Next question stays disabled
            // until first question starts.
            nextQuestionButton.disabled =
                true;

            lockButton.disabled =
                true;

            resetButton.disabled =
                true;

            resetQuestionDisplay();

        } catch (error) {

            console.error(
                "Upload error:",
                error
            );

            quizMessage.textContent =
                error.message;

            uploadQuizButton.disabled =
                false;
        }
    }
);


// ==================================================
// ROOM STATE
// ==================================================

socket.on(
    "roomState",
    data => {

        if (!data) {
            return;
        }

        updatePlayers(
            data.players || []
        );

        updateGame(
            data.game || {}
        );
    }
);


// ==================================================
// PRIVATE HOST SCORES UPDATE
// ==================================================

socket.on(
    "hostScoresUpdate",
    data => {

        if (!data || !Array.isArray(data.players)) {
            return;
        }

        hostPlayerScores.clear();

        data.players.forEach(p => {
            hostPlayerScores.set(
                String(p.playerNumber),
                p.score || 0
            );
        });

        updatePlayers(data.players);
    }
);


// ==================================================
// HOST ONLY - CORRECT ANSWER
// ==================================================

socket.on(
    "hostAnswer",
    data => {

        if (!correctAnswerDisplay) {
            return;
        }

        if (
            data &&
            data.answer !== null &&
            data.answer !== undefined &&
            data.answer !== ""
        ) {

            correctAnswerDisplay.textContent =
                String(data.answer);

        } else {

            correctAnswerDisplay.textContent =
                "NOT PROVIDED";
        }
    }
);

// ==================================================
// UPDATE PLAYERS & SCORING DROPDOWN
// ==================================================

function updatePlayers(
    players
) {

    const previousSelection =
        scorePlayerSelect
            ? scorePlayerSelect.value
            : "";

    playerGrid.innerHTML =
        "";

    if (scorePlayerSelect) {
        scorePlayerSelect.innerHTML =
            '<option value="">-- Select Player --</option>';
    }

    let online =
        0;

    players.forEach(
        player => {

            if (player.connected) {
                online++;
            }

            const pNum =
                String(player.playerNumber);

            const score =
                player.score !== undefined
                    ? player.score
                    : (hostPlayerScores.get(pNum) || 0);

            if (scorePlayerSelect) {
                const opt =
                    document.createElement("option");
                opt.value = pNum;
                opt.textContent = `Player ${pNum} (Current: ${score} pts)`;
                scorePlayerSelect.appendChild(opt);
            }

            const card =
                document.createElement(
                    "div"
                );

            card.className =
                player.connected
                    ? "playerCard online"
                    : "playerCard offline";

            const name =
                document.createElement(
                    "strong"
                );

            name.textContent =
                `PLAYER ${pNum}`;

            const scoreBadge =
                document.createElement(
                    "div"
                );

            scoreBadge.className =
                "playerScoreBadge";

            scoreBadge.textContent =
                `SCORE: ${score} PTS`;

            const status =
                document.createElement(
                    "span"
                );

            status.textContent =
                player.connected
                    ? "CONNECTED"
                    : "OFFLINE";

            card.appendChild(
                name
            );

            card.appendChild(
                scoreBadge
            );

            card.appendChild(
                status
            );

            playerGrid.appendChild(
                card
            );
        }
    );

    if (scorePlayerSelect && previousSelection) {
        scorePlayerSelect.value =
            previousSelection;
    }

    onlineCount.textContent =
        `${online} ONLINE`;
}


// ==================================================
// AWARD SCORE BUTTONS (1 TO 5)
// ==================================================

pointButtons.forEach(btn => {
    btn.addEventListener("click", () => {

        if (!roomId) {
            return;
        }

        const selectedPlayer =
            scorePlayerSelect
                ? scorePlayerSelect.value
                : "";

        if (!selectedPlayer) {
            scoreFeedback.textContent =
                "Select a player first before awarding points.";
            scoreFeedback.className =
                "error";
            return;
        }

        const points =
            Number(btn.dataset.points);

        socket.emit("awardScore", {
            roomId: roomId,
            playerNumber: selectedPlayer,
            points: points
        });
    });
});

socket.on("scoreAwarded", data => {
    if (!data) return;

    scoreFeedback.textContent =
        `Awarded +${data.added} point(s) to Player ${data.playerNumber} (Total: ${data.totalScore} pts — hidden from participants until quiz ends).`;
    scoreFeedback.className =
        "success";
});


// ==================================================
// UPDATE GAME
// ==================================================

function updateGame(
    game
) {

    if (!game) {
        return;
    }

    // Question number
    if (
        Number(game.questionNumber) > 0
    ) {

        questionNumber.textContent =
            game.questionNumber;

    } else {

        questionNumber.textContent =
            "-";
    }

    // Question
    if (game.currentQuestion) {

        displayQuestion(
            game.currentQuestion
        );

    } else {

        resetQuestionDisplay();
    }

    // Buzzer
    if (game.buzzerLocked) {

        buzzerState.textContent =
            "BUZZERS LOCKED";

        buzzerState.className =
            "locked";

    } else {

        buzzerState.textContent =
            "BUZZERS OPEN";

        buzzerState.className =
            "open";
    }

    // Buzz order
    updateBuzzOrder(
        game.buzzOrder || []
    );

    // Buttons
    if (game.roundActive) {

        startQuestionButton.disabled =
            !game.buzzerLocked;

        lockButton.disabled =
            !!game.buzzerLocked;

        nextQuestionButton.disabled =
            false;

        resetButton.disabled =
            !quizUploaded;

    } else {

        lockButton.disabled =
            true;

        resetButton.disabled =
            true;

        nextQuestionButton.disabled =
            !quizUploaded;
    }
}


// ==================================================
// DISPLAY QUESTION
// ==================================================

function displayQuestion(
    question
) {

    if (!question) {
        return;
    }

    hostQuestionDisplay.style.display =
        "block";

    hostQuestionText.textContent =
        question.question ||
        question.text ||
        "";

    hostQuestionOptions.innerHTML =
        "";

    let options =
        question.options;

    if (!Array.isArray(options)) {

        options = [
            question.A,
            question.B,
            question.C,
            question.D
        ].filter(
            option =>
                option !== undefined
        );
    }

    options.forEach(
        (option, index) => {

            const item =
                document.createElement(
                    "div"
                );

            item.className =
                "hostQuestionOption";

            const letter =
                document.createElement(
                    "span"
                );

            letter.className =
                "hostOptionLetter";

            letter.textContent =
                String.fromCharCode(
                    65 + index
                );

            const text =
                document.createElement(
                    "span"
                );

            text.className =
                "hostOptionText";

            text.textContent =
                typeof option ===
                    "object" &&
                option !== null
                    ? (
                        option.text ??
                        option.value ??
                        ""
                    )
                    : String(option);

            item.appendChild(
                letter
            );

            item.appendChild(
                text
            );

            hostQuestionOptions.appendChild(
                item
            );
        }
    );

    const image =
        question.image ||
        question.imageUrl ||
        null;

    if (image) {

        hostQuestionImage.src =
            image;

        hostQuestionImage.style.display =
            "block";

    } else {

        hostQuestionImage.removeAttribute(
            "src"
        );

        hostQuestionImage.style.display =
            "none";
    }
}


// ==================================================
// RESET QUESTION DISPLAY
// ==================================================

function resetQuestionDisplay() {

    hostQuestionDisplay.style.display =
        "none";

    hostQuestionText.textContent =
        "";

    hostQuestionOptions.innerHTML =
        "";

    hostQuestionImage.removeAttribute(
        "src"
    );

    hostQuestionImage.style.display =
        "none";
}


// ==================================================
// BUZZ ORDER
// ==================================================

function updateBuzzOrder(
    order
) {

    buzzOrder.innerHTML =
        "";

    buzzCount.textContent =
        order.length;

    order.forEach(
        (player, index) => {

            const item =
                document.createElement(
                    "li"
                );

            item.textContent =
                `#${index + 1}  PLAYER ${player}`;

            if (index === 0) {

                item.classList.add(
                    "firstBuzzerItem"
                );

                // Auto-select the first buzzer in the score dropdown for convenience
                if (scorePlayerSelect) {
                    scorePlayerSelect.value = String(player);
                }
            }

            buzzOrder.appendChild(
                item
            );
        }
    );

    if (!order.length) {

        firstBuzzer.textContent =
            "WAITING";

        firstBuzzerStatus.textContent =
            "No player has buzzed yet.";

    } else {

        firstBuzzer.textContent =
            `PLAYER ${order[0]}`;

        firstBuzzerStatus.textContent =
            "First player to buzz.";
    }
}


// ==================================================
// START QUESTION
// ==================================================

startQuestionButton.addEventListener(
    "click",
    () => {

        if (!roomId) {
            return;
        }

        if (!quizUploaded) {
            return;
        }

        scoreFeedback.textContent = "";

        socket.emit(
            "startQuestion",
            {
                roomId:
                    roomId
            }
        );
    }
);


// ==================================================
// LOCK BUZZERS
// ==================================================

lockButton.addEventListener(
    "click",
    () => {

        if (!roomId) {
            return;
        }

        socket.emit(
            "lockBuzzers",
            {
                roomId:
                    roomId
            }
        );
    }
);


// ==================================================
// ROUND RESET RESPONSE
// ==================================================

socket.on(
    "roundReset",
    () => {

        // Clear buzz order
        updateBuzzOrder([]);

        // Reset first buzzer
        firstBuzzer.textContent =
            "WAITING";

        firstBuzzerStatus.textContent =
            "No player has buzzed yet.";

        // Reset buzzer display
        buzzerState.textContent =
            "BUZZERS LOCKED";

        buzzerState.className =
            "locked";

        // IMPORTANT:
        // After reset, START QUESTION
        // must become available again.
        startQuestionButton.disabled =
            !quizUploaded;

        // These stay disabled until
        // the new question starts.
        lockButton.disabled =
            true;

        nextQuestionButton.disabled =
            true;

        // Reset remains available
        resetButton.disabled =
            !quizUploaded;

        quizMessage.textContent =
            "Round reset. Ready to start again.";
    }
);

resetButton.addEventListener(
    "click",
    () => {

        if (!roomId) {
            return;
        }

        socket.emit(
            "resetRound",
            {
                roomId:
                    roomId
            }
        );
    }
);


// ==================================================
// NEXT QUESTION
// ==================================================

nextQuestionButton.addEventListener(
    "click",
    () => {

        if (!roomId) {
            return;
        }

        scoreFeedback.textContent = "";

        socket.emit(
            "nextQuestion",
            {
                roomId:
                    roomId
            }
        );
    }
);


// ==================================================
// END QUIZ
// ==================================================

endQuizButton.addEventListener(
    "click",
    () => {

        if (!roomId) {
            return;
        }

        socket.emit(
            "endQuiz",
            {
                roomId:
                    roomId
            }
        );
    }
);


// ==================================================
// HOST ERROR
// ==================================================

socket.on(
    "hostError",
    data => {

        quizMessage.textContent =
            data.message ||
            "Something went wrong.";
    }
);


// ==================================================
// QUIZ ENDED
// ==================================================

socket.on(
    "quizEnded",
    () => {

        buzzerState.textContent =
            "QUIZ ENDED — SCORES REVEALED";

        buzzerState.className =
            "locked";

        lockButton.disabled =
            true;

        startQuestionButton.disabled =
            true;

        nextQuestionButton.disabled =
            true;

        resetButton.disabled =
            true;

        quizMessage.textContent =
            "Quiz has ended and final scores have been displayed to all participants.";
    }
);


// ==================================================
// INITIAL
// ==================================================

setConnectionStatus(
    false
);

resetQuestionDisplay();
