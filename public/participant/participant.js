const socket = io();

// ==================================================
// ELEMENTS
// ==================================================

const joinScreen =
    document.getElementById("joinScreen");

const playerScreen =
    document.getElementById("playerScreen");

const roomCode =
    document.getElementById("roomCode");

const playerNumber =
    document.getElementById("playerNumber");

const joinButton =
    document.getElementById("joinButton");

const joinMessage =
    document.getElementById("joinMessage");

const connectionStatus =
    document.getElementById("connectionStatus");

const statusLight =
    document.getElementById("statusLight");

const statusText =
    document.getElementById("statusText");

const playerName =
    document.getElementById("playerName");

const questionNumber =
    document.getElementById("questionNumber");

const questionDisplay =
    document.getElementById("questionDisplay");

const buzzerState =
    document.getElementById("buzzerState");

const buzzerStateText =
    document.getElementById(
        "buzzerStateText"
    );

const buzzerStatusLight =
    document.getElementById(
        "buzzerStatusLight"
    );

const buzzButton =
    document.getElementById("buzzButton");

const playerMessage =
    document.getElementById(
        "playerMessage"
    );

const changePlayerButton =
    document.getElementById(
        "changePlayerButton"
    );


// ==================================================
// STATE
// ==================================================

let myRoomId = null;
let myPlayerNumber = null;

let hasBuzzed = false;
let buzzerOpen = false;
let hasJoinedQuiz = false;


// ==================================================
// READ ROOM FROM QR URL
// ==================================================

const urlParams =
    new URLSearchParams(
        window.location.search
    );

const qrRoom =
    urlParams.get("room");

if (qrRoom) {

    roomCode.value =
        qrRoom.toUpperCase();
}


// ==================================================
// CONNECTION
// ==================================================

socket.on(
    "connect",
    () => {

        statusLight.className =
            "connected";

        statusText.textContent =
            "CONNECTED TO HOST";

        connectionStatus.classList
            .remove("disconnected");

        connectionStatus.classList
            .add("connected");

        if (
            hasJoinedQuiz &&
            myRoomId &&
            myPlayerNumber
        ) {

            socket.emit(
                "joinRoom",
                {
                    roomId:
                        myRoomId,

                    playerNumber:
                        myPlayerNumber
                }
            );
        }
    }
);


socket.on(
    "disconnect",
    () => {

        statusLight.className =
            "disconnected";

        statusText.textContent =
            "DISCONNECTED";

        connectionStatus.classList
            .remove("connected");

        connectionStatus.classList
            .add("disconnected");

        buzzerOpen =
            false;

        buzzButton.disabled =
            true;

        buzzButton.innerHTML = `
            <span>BUZZ</span>
            <small>CONNECTION LOST</small>
        `;

        playerMessage.textContent =
            "CONNECTION LOST";
    }
);


// ==================================================
// JOIN
// ==================================================

joinButton.addEventListener(
    "click",
    joinQuiz
);


roomCode.addEventListener(
    "keydown",
    event => {

        if (event.key === "Enter") {
            joinQuiz();
        }
    }
);


playerNumber.addEventListener(
    "keydown",
    event => {

        if (event.key === "Enter") {
            joinQuiz();
        }
    }
);


function joinQuiz() {

    const room =
        roomCode.value
            .trim()
            .toUpperCase();

    const player =
        playerNumber.value
            .trim();

    if (!room) {

        joinMessage.textContent =
            "Please enter the room code.";

        return;
    }

    if (!player) {

        joinMessage.textContent =
            "Please enter your player number.";

        return;
    }

    myRoomId =
        room;

    myPlayerNumber =
        player;

    joinMessage.textContent =
        "Joining quiz...";

    socket.emit(
        "joinRoom",
        {
            roomId:
                room,

            playerNumber:
                player
        }
    );
}


// ==================================================
// JOIN RESULT
// ==================================================

socket.on(
    "joinResult",
    data => {

        if (!data.success) {

            joinMessage.textContent =
                data.message ||
                "Unable to join.";

            return;
        }

        myRoomId =
            data.roomId;

        myPlayerNumber =
            data.playerNumber;

        hasJoinedQuiz =
            true;

        joinScreen.style.display =
            "none";

        playerScreen.style.display =
            "block";

        playerName.textContent =
            `PLAYER ${myPlayerNumber}`;

        setBuzzerLocked();

        playerMessage.textContent =
            "WAITING FOR HOST";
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

        updateGame(
            data.game || {}
        );
    }
);


// ==================================================
// UPDATE GAME
// ==================================================

function updateGame(
    game
) {

    const number =
        Number(
            game.questionNumber || 0
        );

    questionNumber.textContent =
        number > 0
            ? number
            : "-";

    displayQuestion(
        game.currentQuestion
    );

    const order =
        Array.isArray(
            game.buzzOrder
        )
            ? game.buzzOrder
            : [];

    hasBuzzed =
        order.includes(
            String(myPlayerNumber)
        );

    if (!game.roundActive) {

        setBuzzerLocked();

        playerMessage.textContent =
            "WAITING FOR QUESTION";

        return;
    }

    if (hasBuzzed) {

        const position =
            order.indexOf(
                String(myPlayerNumber)
            ) + 1;

        setBuzzerBuzzed(
            position
        );

        return;
    }

    if (game.buzzerLocked) {

        setBuzzerLocked();

        playerMessage.textContent =
            "BUZZER LOCKED";

    } else {

        setBuzzerOpen();

        playerMessage.textContent =
            "BUZZ NOW";
    }
}


// ==================================================
// DISPLAY QUESTION
// ==================================================

function displayQuestion(
    question
) {

    questionDisplay.innerHTML =
        "";

    if (!question) {

        questionDisplay.textContent =
            "Waiting for the host...";

        return;
    }

    const text =
        question.question ??
        question.text ??
        "";

    const questionText =
        document.createElement(
            "div"
        );

    questionText.className =
        "questionText";

    questionText.textContent =
        text;

    questionDisplay.appendChild(
        questionText
    );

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

    if (options.length) {

        const container =
            document.createElement(
                "div"
            );

        container.className =
            "questionOptions";

        options.forEach(
            (option, index) => {

                const item =
                    document.createElement(
                        "div"
                    );

                item.className =
                    "questionOption";

                const letter =
                    document.createElement(
                        "span"
                    );

                letter.className =
                    "optionLetter";

                letter.textContent =
                    String.fromCharCode(
                        65 + index
                    );

                const text =
                    document.createElement(
                        "span"
                    );

                text.className =
                    "optionText";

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

                container.appendChild(
                    item
                );
            }
        );

        questionDisplay.appendChild(
            container
        );
    }

    const image =
        question.image ||
        question.imageUrl ||
        null;

    if (image) {

        const imageElement =
            document.createElement(
                "img"
            );

        imageElement.className =
            "questionImage";

        imageElement.src =
            image;

        imageElement.alt =
            "Question image";

        questionDisplay.appendChild(
            imageElement
        );
    }
}


// ==================================================
// BUZZER OPEN
// ==================================================

function setBuzzerOpen() {

    buzzerOpen =
        true;

    buzzerState.className =
        "buzzerOpen";

    buzzerStateText.textContent =
        "BUZZER OPEN";

    buzzButton.disabled =
        false;

    buzzButton.innerHTML = `
        <span>BUZZ</span>
        <small>PRESS TO BUZZ</small>
    `;

    buzzerStatusLight.className =
        "open";
}


// ==================================================
// BUZZER LOCKED
// ==================================================

function setBuzzerLocked() {

    buzzerOpen =
        false;

    buzzerState.className =
        "buzzerLocked";

    buzzerStateText.textContent =
        "BUZZER LOCKED";

    buzzButton.disabled =
        true;

    buzzButton.innerHTML = `
        <span>BUZZ</span>
        <small>WAITING FOR HOST</small>
    `;

    buzzerStatusLight.className =
        "locked";
}


// ==================================================
// BUZZ RECORDED
// ==================================================

function setBuzzerBuzzed(
    position
) {

    buzzerOpen =
        false;

    buzzButton.disabled =
        true;

    buzzerState.className =
        "buzzerBuzzed";

    buzzerStateText.textContent =
        "BUZZ RECORDED";

    buzzerStatusLight.className =
        "buzzed";

    buzzButton.innerHTML = `
        <span>BUZZ</span>
        <small>BUZZ RECORDED</small>
    `;

    playerMessage.textContent =
        `YOU BUZZED — POSITION #${position}`;
}


// ==================================================
// BUZZ BUTTON
// ==================================================

buzzButton.addEventListener(
    "click",
    () => {

        if (!buzzerOpen) {
            return;
        }

        if (hasBuzzed) {
            return;
        }

        if (!socket.connected) {
            return;
        }

        buzzButton.disabled =
            true;

        playerMessage.textContent =
            "BUZZING...";

        socket.emit(
            "buzz",
            {
                roomId:
                    myRoomId
            }
        );
    }
);


// ==================================================
// BUZZ RESULT
// ==================================================

socket.on(
    "buzzResult",
    result => {

        if (!result) {
            return;
        }

        if (
            String(
                result.playerNumber
            ) ===
            String(
                myPlayerNumber
            )
        ) {

            hasBuzzed =
                true;

            setBuzzerBuzzed(
                result.position
            );

            vibratePhone();
        }
    }
);


// ==================================================
// BUZZ REJECTED
// ==================================================

socket.on(
    "buzzRejected",
    result => {

        if (!result) {
            return;
        }

        if (
            result.message ===
            "You already buzzed."
        ) {

            hasBuzzed =
                true;

            buzzButton.disabled =
                true;

            playerMessage.textContent =
                "YOU ALREADY BUZZED";

            return;
        }

        if (
            result.message ===
            "Buzzer is locked."
        ) {

            setBuzzerLocked();

            playerMessage.textContent =
                "BUZZER LOCKED";
        }
    }
);


// ==================================================
// LOCK EVENT
// ==================================================

socket.on(
    "buzzersLocked",
    () => {

        if (!hasBuzzed) {

            setBuzzerLocked();

            playerMessage.textContent =
                "BUZZERS LOCKED";
        }
    }
);


// ==================================================
// RESET
// ==================================================

socket.on(
    "roundReset",
    () => {

        hasBuzzed =
            false;

        buzzerOpen =
            false;

        setBuzzerLocked();

        playerMessage.textContent =
            "WAITING FOR QUESTION";
    }
);


// ==================================================
// NEXT QUESTION
// ==================================================

socket.on(
    "nextQuestion",
    () => {

        hasBuzzed =
            false;

        playerMessage.textContent =
            "NEW QUESTION";
    }
);


// ==================================================
// QUIZ ENDED
// ==================================================

socket.on(
    "quizEnded",
    () => {

        hasBuzzed =
            false;

        setBuzzerLocked();

        playerMessage.textContent =
            "QUIZ ENDED";
    }
);


// ==================================================
// CHANGE PLAYER
// ==================================================

changePlayerButton.addEventListener(
    "click",
    () => {

        hasJoinedQuiz =
            false;

        myRoomId =
            null;

        myPlayerNumber =
            null;

        hasBuzzed =
            false;

        buzzerOpen =
            false;

        playerScreen.style.display =
            "none";

        joinScreen.style.display =
            "block";

        playerNumber.value =
            "";

        joinMessage.textContent =
            "";

        questionDisplay.textContent =
            "Waiting for the host...";

        questionNumber.textContent =
            "-";
    }
);


// ==================================================
// HOST DISCONNECTED
// ==================================================

socket.on(
    "hostDisconnected",
    () => {

        setBuzzerLocked();

        playerMessage.textContent =
            "HOST DISCONNECTED";
    }
);


// ==================================================
// VIBRATION
// ==================================================

function vibratePhone() {

    if (
        "vibrate" in navigator
    ) {

        navigator.vibrate(
            [
                120,
                70,
                120
            ]
        );
    }
}