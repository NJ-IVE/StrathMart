require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const { testConnection } = require('./config/db');

const authRoutes     = require('./routes/auth');
const listingsRoutes = require('./routes/listings');
const chatRoutes     = require('./routes/chat');
const paymentsRoutes = require('./routes/payments');
const ratingsRoutes  = require('./routes/ratings');
const adminRoutes    = require('./routes/admin');
const sellerRouter   = require('./routes/seller');
const { initializeChatSocket } = require('./sockets/chat');

const app = express();

app.use(cors());
app.use(express.json());

const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'StrathMart API' });
});


app.use('/api/auth',     authRoutes);
app.use('/api/listings', listingsRoutes);
app.use('/api/chat',     chatRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/ratings',  ratingsRoutes);
app.use('/api/seller',   sellerRouter);
app.use('/api/admin',    adminRoutes);
app.use('/api/users', require('./routes/users'));

app.use((err, req, res, next) => {
  console.error('[ERROR]', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error.' });
});

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: '*' },
});

initializeChatSocket(io);

const PORT = process.env.PORT || 5000;

const start = async () => {
  await testConnection();
  server.listen(PORT, () => {
    console.log(`[Server] StrathMart API running on port ${PORT}`);
  });
};

start();
