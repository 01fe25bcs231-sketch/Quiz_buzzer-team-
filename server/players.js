class PlayerManager {
    constructor() {
        this.players = new Map();
    }

    addPlayer(playerNumber, socketId) {
        const number = String(playerNumber);

        // Never replace an actively connected player.
        const existingPlayer = this.players.get(number);

        if (existingPlayer && existingPlayer.connected) {
            return {
                success: false,
                message: `Player ${number} is already connected.`
            };
        }

        // Preserve existing score on reconnect if player entry already existed
        const existingScore = existingPlayer ? existingPlayer.score : 0;

        this.players.set(number, {
            playerNumber: number,
            socketId: socketId,
            connected: true,
            score: existingScore
        });

        return {
            success: true
        };
    }

    removePlayer(playerNumber, socketId = null) {
        const number = String(playerNumber);
        const player = this.players.get(number);

        if (!player) {
            return false;
        }

        // If a socket ID was supplied, make sure an old
        // socket cannot disconnect a newer connection.
        if (
            socketId !== null &&
            player.socketId !== socketId
        ) {
            return false;
        }

        player.connected = false;

        return true;
    }

    reconnectPlayer(playerNumber, socketId) {
        const number = String(playerNumber);
        const player = this.players.get(number);

        if (!player) {
            return {
                success: false,
                message: `Player ${number} does not exist.`
            };
        }

        if (player.connected) {
            return {
                success: false,
                message: `Player ${number} is already connected.`
            };
        }

        player.socketId = socketId;
        player.connected = true;

        return {
            success: true
        };
    }

    awardScore(playerNumber, points) {
        const number = String(playerNumber);
        const player = this.players.get(number);

        if (!player) {
            return {
                success: false,
                message: `Player ${number} not found.`
            };
        }

        const numericPoints = Number(points);
        if (!Number.isInteger(numericPoints) || numericPoints < 1 || numericPoints > 5) {
            return {
                success: false,
                message: "Score must be between 1 and 5."
            };
        }

        player.score = (player.score || 0) + numericPoints;

        return {
            success: true,
            playerNumber: number,
            added: numericPoints,
            totalScore: player.score
        };
    }

    resetAllScores() {
        for (const player of this.players.values()) {
            player.score = 0;
        }
    }

    getPlayer(playerNumber) {
        return this.players.get(
            String(playerNumber)
        );
    }

    getAllPlayers() {
        return Array.from(
            this.players.values()
        );
    }

    isPlayerConnected(playerNumber) {
        const player =
            this.players.get(
                String(playerNumber)
            );

        return player
            ? player.connected
            : false;
    }

    removePlayerCompletely(playerNumber) {
        this.players.delete(
            String(playerNumber)
        );
    }
}

module.exports = PlayerManager;
