const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = 3000;

// Host password
const HOST_PASSWORD = "quiz123";

app.use(express.static("public"));

let order = [];
let hostSocketId = null;

io.on("connection", (socket) => {

    console.log("A user connected");

    // Send current buzz order to newly connected user
    socket.emit("buzzUpdate", order);


    // Host login
    socket.on("hostLogin", (password) => {

        if (password === HOST_PASSWORD) {

            hostSocketId = socket.id;
            socket.data.isHost = true;

            socket.emit("hostLoginResult", true);

            console.log("Host logged in");

        } else {

            socket.emit("hostLoginResult", false);

            console.log("Wrong host password");

        }

    });


    // Participant buzz
    socket.on("buzz", (team) => {

        console.log("Team buzzed:", team);

        if (!order.includes(team)) {

            order.push(team);

        }

        io.emit("buzzUpdate", order);

    });


    // Reset - ONLY HOST can do this
    socket.on("reset", () => {

        if (!socket.data.isHost) {

            console.log("Unauthorized reset attempt");

            return;

        }

        order = [];

        io.emit("buzzUpdate", order);

        console.log("Buzzer reset by host");

    });


    // If host disconnects
    socket.on("disconnect", () => {

        console.log("A user disconnected");

        if (socket.id === hostSocketId) {

            hostSocketId = null;

        }

    });

});


server.listen(PORT, "0.0.0.0", () => {

    console.log(`Server is running on port ${PORT}`);

});