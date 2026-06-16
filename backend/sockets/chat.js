const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

const initializeChatSocket = (io) => {
  // SECTION 1 — JWT auth middleware
  io.use((socket, next) => {
    const raw = socket.handshake.auth?.token;
    if (!raw) return next(new Error('Authentication required.'));
    const token = raw.startsWith('Bearer ') ? raw.slice(7) : raw;
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = { id: decoded.id, role: decoded.role };
      next();
    } catch {
      next(new Error('Invalid or expired token.'));
    }
  });

  // SECTION 2 — Connection handler
  io.on('connection', (socket) => {
    console.log(`[Chat] Connected: ${socket.id} | user: ${socket.user.id}`);

    // EVENT A: join_room
    socket.on('join_room', async ({ listingId, buyerId } = {}) => {
      try {
        if (!listingId || !buyerId) {
          socket.emit('chat_error', { message: 'listingId and buyerId are required.' });
          return;
        }

        const listingResult = await pool.query(
          "SELECT seller_id FROM listings WHERE listing_id = $1 AND status != 'removed'",
          [listingId]
        );
        if (listingResult.rows.length === 0) {
          socket.emit('chat_error', { message: 'Listing not found.' });
          return;
        }

        const { seller_id } = listingResult.rows[0];
        const sellerUserResult = await pool.query(
          'SELECT user_id FROM sellers WHERE seller_id = $1',
          [seller_id]
        );
        const sellerUserId = sellerUserResult.rows[0]?.user_id;

        const callerId = socket.user.id;
        const isBuyer = callerId === buyerId;
        const isSeller = callerId === sellerUserId;

        if (!isBuyer && !isSeller) {
          socket.emit('chat_error', { message: 'Access denied.' });
          return;
        }

        const room = `chat_${listingId}_${buyerId}`;
        socket.join(room);
        socket.emit('room_joined', { room });
        console.log(`[Chat] ${socket.user.id} joined room ${room}`);
      } catch (err) {
        socket.emit('chat_error', { message: err.message });
      }
    });

    // EVENT B: send_message
    socket.on('send_message', async ({ listingId, buyerId, receiverId, messageBody } = {}) => {
      try {
        if (!listingId || !buyerId || !receiverId || !messageBody?.trim()) {
          socket.emit('chat_error', { message: 'listingId, buyerId, receiverId, and messageBody are required.' });
          return;
        }

        const listingResult = await pool.query(
          "SELECT seller_id FROM listings WHERE listing_id = $1 AND status != 'removed'",
          [listingId]
        );
        if (listingResult.rows.length === 0) {
          socket.emit('chat_error', { message: 'Listing not found.' });
          return;
        }

        const { seller_id } = listingResult.rows[0];
        const sellerUserResult = await pool.query(
          'SELECT user_id FROM sellers WHERE seller_id = $1',
          [seller_id]
        );
        const sellerUserId = sellerUserResult.rows[0]?.user_id;

        const callerId = socket.user.id;
        if (callerId !== buyerId && callerId !== sellerUserId) {
          socket.emit('chat_error', { message: 'Access denied.' });
          return;
        }

        const result = await pool.query(
          `INSERT INTO chat_messages (listing_id, sender_id, receiver_id, message_body, message_meta)
           VALUES ($1, $2, $3, $4, '{}') RETURNING *`,
          [listingId, socket.user.id, receiverId, messageBody.trim()]
        );

        const room = `chat_${listingId}_${buyerId}`;
        io.to(room).emit('new_message', result.rows[0]);
      } catch (err) {
        socket.emit('chat_error', { message: err.message });
      }
    });

    // EVENT C: send_payment_request
    socket.on('send_payment_request', async ({ listingId, buyerId, receiverId, offerAmount } = {}) => {
      try {
        if (!listingId || !buyerId || !receiverId || !offerAmount) {
          socket.emit('chat_error', { message: 'listingId, buyerId, receiverId, and offerAmount are required.' });
          return;
        }

        if (socket.user.role !== 'seller') {
          socket.emit('chat_error', { message: 'Only verified sellers may send payment requests.' });
          return;
        }

        if (isNaN(Number(offerAmount)) || Number(offerAmount) <= 0) {
          socket.emit('chat_error', { message: 'offerAmount must be a positive number.' });
          return;
        }

        const listingResult = await pool.query(
          `SELECT l.seller_id, s.user_id AS seller_user_id
           FROM listings l
           JOIN sellers s ON l.seller_id = s.seller_id
           WHERE l.listing_id = $1 AND l.status != 'removed'`,
          [listingId]
        );
        if (listingResult.rows.length === 0) {
          socket.emit('chat_error', { message: 'Listing not found.' });
          return;
        }

        const { seller_user_id } = listingResult.rows[0];
        if (seller_user_id !== socket.user.id) {
          socket.emit('chat_error', { message: 'Access denied. You do not own this listing.' });
          return;
        }

        const meta = JSON.stringify({
          type: 'payment_request',
          offer_amount: Number(offerAmount),
          offer_status: 'pending',
        });

        const result = await pool.query(
          `INSERT INTO chat_messages (listing_id, sender_id, receiver_id, message_body, message_meta)
           VALUES ($1, $2, $3, NULL, $4) RETURNING *`,
          [listingId, socket.user.id, receiverId, meta]
        );

        const room = `chat_${listingId}_${buyerId}`;
        io.to(room).emit('payment_request_received', result.rows[0]);
      } catch (err) {
        socket.emit('chat_error', { message: err.message });
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Chat] Disconnected: ${socket.id}`);
    });
  });
};

module.exports = { initializeChatSocket };
