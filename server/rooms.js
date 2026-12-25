class RoomManager {

    constructor() {
        this.rooms = new Map();
    }


    createRoom(roomId, hostSocketId) {

        this.rooms.set(roomId, {

            roomId: roomId,

            hostSocketId: hostSocketId,

            players: new Set(),

            active: true

        });

        return this.rooms.get(roomId);
    }


    getRoom(roomId) {

        return this.rooms.get(roomId);

    }


    addPlayer(roomId, playerNumber) {

        const room = this.rooms.get(roomId);

        if (!room) {
            return false;
        }

        room.players.add(String(playerNumber));

        return true;
    }


    removePlayer(roomId, playerNumber) {

        const room = this.rooms.get(roomId);

        if (!room) {
            return false;
        }

        room.players.delete(String(playerNumber));

        return true;
    }


    getPlayers(roomId) {

        const room = this.rooms.get(roomId);

        if (!room) {
            return [];
        }

        return Array.from(room.players);
    }


    setHost(roomId, socketId) {

        const room = this.rooms.get(roomId);

        if (!room) {
            return false;
        }

        room.hostSocketId = socketId;

        return true;
    }


    isHost(roomId, socketId) {

        const room = this.rooms.get(roomId);

        if (!room) {
            return false;
        }

        return room.hostSocketId === socketId;
    }


    closeRoom(roomId) {

        const room = this.rooms.get(roomId);

        if (room) {

            room.active = false;

        }

    }


    deleteRoom(roomId) {

        this.rooms.delete(roomId);

    }

}


module.exports = RoomManager;