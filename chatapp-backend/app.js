const http = require('http');
const cors = require('cors');
const express = require('express');
const helmet = require('helmet');
const morgan = require('morgan');
const { Server } = require('socket.io');

const { clientOrigin } = require('./config');
const { isAuthenticated } = require('./middleware/authMiddleware');
const errorMiddleware = require('./middleware/errMiddleware');
const chatRoutes = require('./routes/chatRoutes');
const userRoutes = require('./routes/userRoutes');
const setUpSockets = require('./sockets');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: clientOrigin } });

app.set('io', io); // the chat controller uses this to push messages
setUpSockets(io);

if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));
app.use(helmet());
app.use(cors({ origin: clientOrigin }));
app.use(express.json({ limit: '20kb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/users', userRoutes);
app.use('/api/chat', isAuthenticated, chatRoutes);
app.use((req, res) => res.status(404).json({ message: 'Not found.' }));
app.use(errorMiddleware);

module.exports = { app, server, io };
