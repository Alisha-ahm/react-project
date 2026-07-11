const socketIo = require('socket.io');
const userModel = require('./models/user.model');
const captainModel = require('./models/captain.model');

let io;

function initializeSocket(server) {
    io = socketIo(server, {
        cors: {
            origin: '*',
            methods: ['GET', 'POST']
        }
    });

    io.on('connection', (socket) => {
        console.log(`Client connected: ${socket.id}`);

        socket.on('join', async (data) => {
            const { userId, userType } = data;
            console.log('Socket join received', { socketId: socket.id, userId, userType });

            const roomName = userId?.toString();
            if (roomName) {
                socket.join(roomName);
                console.log('Socket joined room', roomName);
            }

            if (userType === 'captain') {
                socket.join('captains');
                console.log('Socket joined captains room', socket.id);
            }

            try {
                if (userType === 'user') {
                    await userModel.findByIdAndUpdate(userId, { socketId: socket.id });
                } else if (userType === 'captain') {
                    await captainModel.findByIdAndUpdate(userId, { socketId: socket.id });
                }
            } catch (err) {
                console.error('Failed to store socketId for join', err);
            }
        });


        socket.on('update-location-captain', async (data) => {
            const { userId, location } = data;

            if (!location || !location.ltd || !location.lng) {
                return socket.emit('error', { message: 'Invalid location data' });
            }

            await captainModel.findByIdAndUpdate(userId, {
                location: {
                    ltd: location.ltd,
                    lng: location.lng
                }
            });
        });

        socket.on('disconnect', () => {
            console.log(`Client disconnected: ${socket.id}`);
        });
    });
}

const sendMessageToSocketId = (socketId, messageObject) => {
    console.log('emit to socketId', socketId, messageObject.event, messageObject.data);

    if (!io) {
        console.log('Socket.io not initialized.');
        return;
    }

    try {
        io.to(socketId).emit(messageObject.event, messageObject.data);
    } catch (err) {
        console.error('Failed to emit to socketId', socketId, err);
    }
}

const sendMessageToUserId = (userId, messageObject) => {
    console.log('emit to userId room', userId, messageObject.event, messageObject.data);
    if (!io) {
        console.log('Socket.io not initialized.');
        return;
    }

    try {
        io.to(userId).emit(messageObject.event, messageObject.data);
    } catch (err) {
        console.error('Failed to emit to userId', userId, err);
    }
}

const sendMessageToRoom = (room, messageObject) => {
    console.log('emit to room', room, messageObject.event, messageObject.data);
    if (!io) {
        console.log('Socket.io not initialized.');
        return;
    }

    try {
        io.to(room).emit(messageObject.event, messageObject.data);
    } catch (err) {
        console.error('Failed to emit to room', room, err);
    }
}

module.exports = { initializeSocket, sendMessageToSocketId, sendMessageToUserId, sendMessageToRoom };