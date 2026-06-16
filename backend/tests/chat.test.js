const axios = require('axios');
const { io } = require('socket.io-client');

const BASE_URL = 'http://localhost:5000';
const SOCKET_URL = 'http://localhost:5000';

const waitForEvent = (socket, eventName, timeout = 5000) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Timeout waiting for '${eventName}'`)),
      timeout
    );
    socket.once(eventName, (data) => { clearTimeout(timer); resolve(data); });
  });

const connectSocket = (token) =>
  new Promise((resolve, reject) => {
    const socket = io(SOCKET_URL, { auth: { token: 'Bearer ' + token } });
    socket.once('connect', () => resolve(socket));
    socket.once('connect_error', (err) => reject(err));
  });

(async () => {
  let buyerToken, buyerId, sellerToken, sellerId, listingId;
  let buyerSocket, sellerSocket;

  try {
    // --- SETUP PHASE ---

    // Step 1 — Register fresh test buyer
    console.log('\n[Test 1] Register fresh test buyer');
    const uniqueEmail = `testbuyer_${Date.now()}@strathmore.edu`;
    try {
      const res = await axios.post(BASE_URL + '/api/auth/register/buyer', {
        full_name: 'Test Buyer',
        email: uniqueEmail,
        password: 'Buyer@1234',
      });
      if (res.status === 201) {
        console.log('PASS', { uniqueEmail });
      } else {
        console.log('FAIL — unexpected status:', res.status);
        process.exit(1);
      }
    } catch (err) {
      console.log('FAIL', err.response?.data || err.message);
      process.exit(1);
    }

    // Step 2 — Login test buyer
    console.log('\n[Test 2] Login test buyer');
    try {
      const res = await axios.post(BASE_URL + '/api/auth/login', {
        email: uniqueEmail,
        password: 'Buyer@1234',
      });
      buyerToken = res.data.token;
      buyerId = res.data.user.id;
      console.log('PASS', { buyerId });
    } catch (err) {
      console.log('FAIL', err.response?.data || err.message);
      process.exit(1);
    }

    // Step 3 — Login seller Brian
    console.log('\n[Test 3] Login seller Brian');
    try {
      const res = await axios.post(BASE_URL + '/api/auth/login', {
        email: 'brian.otieno@strathmore.edu',
        password: 'Test@1234',
      });
      sellerToken = res.data.token;
      sellerId = res.data.user.id;
      console.log('PASS', { sellerId });
    } catch (err) {
      console.log('FAIL', err.response?.data || err.message);
      process.exit(1);
    }

    // Step 4 — Create fresh listing as Brian
    console.log('\n[Test 4] Create fresh listing as Brian');
    try {
      const res = await axios.post(
        BASE_URL + '/api/listings',
        {
          title: 'Chat Test Listing',
          description: 'Created by chat test runner',
          price: 650,
          category: 'electronics',
          condition: 'used',
        },
        { headers: { Authorization: 'Bearer ' + sellerToken } }
      );
      if (res.status === 201) {
        listingId = res.data.listing.listing_id;
        console.log('PASS', { listingId });
      } else {
        console.log('FAIL — unexpected status:', res.status);
        process.exit(1);
      }
    } catch (err) {
      console.log('FAIL', err.response?.data || err.message);
      process.exit(1);
    }

    // Step 5 — Publish listing
    console.log('\n[Test 5] Publish listing');
    try {
      const res = await axios.patch(
        BASE_URL + '/api/listings/' + listingId + '/status',
        { status: 'active' },
        { headers: { Authorization: 'Bearer ' + sellerToken } }
      );
      if (res.status === 200) {
        console.log('PASS');
      } else {
        console.log('FAIL — unexpected status:', res.status);
        process.exit(1);
      }
    } catch (err) {
      console.log('FAIL', err.response?.data || err.message);
      process.exit(1);
    }

    // --- SOCKET PHASE ---

    // Step 6 — Connect both sockets
    console.log('\n[Test 6] Connect both sockets');
    try {
      buyerSocket = await connectSocket(buyerToken);
      sellerSocket = await connectSocket(sellerToken);
      console.log('PASS', { buyerSocketId: buyerSocket.id, sellerSocketId: sellerSocket.id });
    } catch (err) {
      console.log('FAIL', err.message);
      process.exit(1);
    }

    // Step 7 — Buyer joins room
    console.log('\n[Test 7] Buyer joins room');
    try {
      const eventPromise = waitForEvent(buyerSocket, 'room_joined');
      buyerSocket.emit('join_room', { listingId, buyerId });
      const data = await eventPromise;
      console.log('PASS', { room: data.room });
    } catch (err) {
      console.log('FAIL', err.message);
    }

    // Step 8 — Seller joins same room
    console.log('\n[Test 8] Seller joins same room');
    try {
      const eventPromise = waitForEvent(sellerSocket, 'room_joined');
      sellerSocket.emit('join_room', { listingId, buyerId });
      const data = await eventPromise;
      console.log('PASS', { room: data.room });
    } catch (err) {
      console.log('FAIL', err.message);
    }

    // Step 9 — Buyer sends message, seller receives it
    console.log('\n[Test 9] Buyer sends message, seller receives it');
    try {
      const eventPromise = waitForEvent(sellerSocket, 'new_message');
      buyerSocket.emit('send_message', {
        listingId,
        buyerId,
        receiverId: sellerId,
        messageBody: 'Hi, is this still available?',
      });
      const data = await eventPromise;
      console.log('PASS', { message_id: data.message_id, message_body: data.message_body });
    } catch (err) {
      console.log('FAIL', err.message);
    }

    // Step 10 — Seller sends payment request, buyer receives it
    console.log('\n[Test 10] Seller sends payment request, buyer receives it');
    try {
      const eventPromise = waitForEvent(buyerSocket, 'payment_request_received');
      sellerSocket.emit('send_payment_request', {
        listingId,
        buyerId,
        receiverId: buyerId,
        offerAmount: 450,
      });
      const data = await eventPromise;
      console.log('PASS', { message_id: data.message_id, offer_amount: data.message_meta?.offer_amount });
    } catch (err) {
      console.log('FAIL', err.message);
    }

    // --- REST PHASE ---

    // Step 11 — GET message history as buyer
    console.log('\n[Test 11] GET message history as buyer');
    try {
      const res = await axios.get(
        BASE_URL + '/api/chat/' + listingId + '/messages?buyerId=' + buyerId,
        { headers: { Authorization: 'Bearer ' + buyerToken } }
      );
      const messages = res.data.messages;
      if (res.status === 200 && messages.length === 2) {
        console.log('PASS', { count: messages.length });
      } else {
        console.log('FAIL — expected 2 messages, got:', messages.length);
      }
    } catch (err) {
      console.log('FAIL', err.response?.data || err.message);
    }

    // Step 12 — Mark messages read as buyer
    console.log('\n[Test 12] Mark messages read as buyer');
    try {
      const res = await axios.patch(
        BASE_URL + '/api/chat/' + listingId + '/read?buyerId=' + buyerId,
        {},
        { headers: { Authorization: 'Bearer ' + buyerToken } }
      );
      if (res.status === 200) {
        console.log('PASS', { message: res.data.message });
      } else {
        console.log('FAIL — unexpected status:', res.status);
      }
    } catch (err) {
      console.log('FAIL', err.response?.data || err.message);
    }

    // Step 13 — GET history without auth returns 401
    console.log('\n[Test 13] GET history without auth returns 401');
    try {
      const res = await axios.get(
        BASE_URL + '/api/chat/' + listingId + '/messages?buyerId=' + buyerId
      );
      console.log('FAIL — expected 401, got:', res.status);
    } catch (err) {
      const status = err.response?.status;
      if (status === 401) {
        console.log('PASS', { status });
      } else {
        console.log('FAIL — unexpected status:', status, err.response?.data);
      }
    }

    // --- TEARDOWN ---
    if (buyerSocket) buyerSocket.disconnect();
    if (sellerSocket) sellerSocket.disconnect();
    console.log('\nDone.\n');
    process.exit(0);
  } catch (err) {
    if (buyerSocket) buyerSocket.disconnect();
    if (sellerSocket) sellerSocket.disconnect();
    console.error('Unexpected error:', err.message);
    process.exit(1);
  }
})();
