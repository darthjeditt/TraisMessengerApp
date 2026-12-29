const User = require('./models/userModel');
const { readToken } = require('./middleware/authMiddleware');

/** Live connections. Each user gets a private room, so messages reach only the right people. */
module.exports = (io) => {
    io.use((socket, next) => {
        try {
            socket.userId = readToken(socket.handshake.auth.token);
            next();
        } catch {
            next(new Error('Please log in.'));
        }
    });

    const setOnline = async (userId, online) => {
        try {
            await User.updateOne({ _id: userId }, { online });
            io.emit('status', { userId, online });
        } catch (error) {
            console.error('Could not update online status:', error.message);
        }
    };

    io.on('connection', (socket) => {
        const { userId } = socket;
        socket.join(userId);
        setOnline(userId, true);

        socket.on('disconnect', () => {
            // Someone with two tabs open is still online after closing one.
            if (!io.sockets.adapter.rooms.has(userId)) setOnline(userId, false);
        });
    });
};
