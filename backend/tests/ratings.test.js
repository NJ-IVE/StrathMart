const axios = require('axios');
const path = require('path');
const { Pool } = require('pg');

require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const BASE_URL = 'http://localhost:5000';
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

(async () => {
  let buyerToken, buyerId;
  let sellerToken, sellerUserId, sellerSellerId;
  let listingId;
  let completedTxId, initiatedTxId;
  let ratingId;

  try {
    // Step 1 — Register fresh buyer
    console.log('\n[Test 1] Register fresh buyer');
    const uniqueEmail = `testbuyer_${Date.now()}@strathmore.edu`;
    try {
      const res = await axios.post(BASE_URL + '/api/auth/register/buyer', {
        full_name: 'Ratings Test Buyer',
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

    // Step 2 — Login fresh buyer
    console.log('\n[Test 2] Login fresh buyer');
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

    // Step 3 — Login Brian
    console.log('\n[Test 3] Login Brian (seller)');
    try {
      const res = await axios.post(BASE_URL + '/api/auth/login', {
        email: 'brian.otieno@strathmore.edu',
        password: 'Test@1234',
      });
      sellerToken = res.data.token;
      sellerUserId = res.data.user.id;
      console.log('PASS', { sellerUserId });
    } catch (err) {
      console.log('FAIL', err.response?.data || err.message);
      process.exit(1);
    }

    // Step 4 — Query Brian's seller_id from DB
    console.log('\n[Test 4] Resolve Brian\'s seller_id from DB');
    try {
      const result = await pool.query(
        'SELECT seller_id FROM sellers WHERE user_id = $1',
        [sellerUserId]
      );
      if (result.rows.length === 0) {
        console.log('FAIL — seller record not found for user:', sellerUserId);
        process.exit(1);
      }
      sellerSellerId = result.rows[0].seller_id;
      console.log('PASS', { sellerSellerId });
    } catch (err) {
      console.log('FAIL', err.message);
      process.exit(1);
    }

    // Step 5 — Create listing as Brian
    console.log('\n[Test 5] Create listing as Brian');
    try {
      const res = await axios.post(
        BASE_URL + '/api/listings',
        {
          title: 'Ratings Test Listing',
          description: 'Created by ratings test runner',
          price: 750,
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

    // Step 6 — Activate listing
    console.log('\n[Test 6] Activate listing');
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

    // Step 7 — Insert completed transaction directly
    console.log('\n[Test 7] Insert completed transaction via DB');
    try {
      const result = await pool.query(
        `INSERT INTO transactions (listing_id, buyer_id, seller_id, amount, status, initiated_at, completed_at)
         VALUES ($1, $2, $3, 750, 'completed', NOW(), NOW()) RETURNING transaction_id`,
        [listingId, buyerId, sellerSellerId]
      );
      completedTxId = result.rows[0].transaction_id;
      console.log('PASS', { completedTxId });
    } catch (err) {
      console.log('FAIL', err.message);
      process.exit(1);
    }

    // Step 8 — Insert initiated transaction directly
    console.log('\n[Test 8] Insert initiated transaction via DB');
    try {
      const result = await pool.query(
        `INSERT INTO transactions (listing_id, buyer_id, seller_id, amount, status, initiated_at)
         VALUES ($1, $2, $3, 750, 'initiated', NOW()) RETURNING transaction_id`,
        [listingId, buyerId, sellerSellerId]
      );
      initiatedTxId = result.rows[0].transaction_id;
      console.log('PASS', { initiatedTxId });
    } catch (err) {
      console.log('FAIL', err.message);
      process.exit(1);
    }

    // Step 9 — Missing transaction_id → 400
    console.log('\n[Test 9] Missing transaction_id → expect 400');
    try {
      const res = await axios.post(
        BASE_URL + '/api/ratings',
        { ratee_id: sellerUserId, score: 4 },
        { headers: { Authorization: 'Bearer ' + buyerToken } }
      );
      console.log('FAIL — expected 400, got:', res.status);
    } catch (err) {
      const status = err.response?.status;
      if (status === 400) {
        console.log('PASS', { status, error: err.response?.data?.error });
      } else {
        console.log('FAIL — unexpected status:', status, err.response?.data);
      }
    }

    // Step 10 — Score out of range → 400
    console.log('\n[Test 10] Score 9 → expect 400');
    try {
      const res = await axios.post(
        BASE_URL + '/api/ratings',
        { transaction_id: completedTxId, ratee_id: sellerUserId, score: 9 },
        { headers: { Authorization: 'Bearer ' + buyerToken } }
      );
      console.log('FAIL — expected 400, got:', res.status);
    } catch (err) {
      const status = err.response?.status;
      if (status === 400) {
        console.log('PASS', { status, error: err.response?.data?.error });
      } else {
        console.log('FAIL — unexpected status:', status, err.response?.data);
      }
    }

    // Step 11 — Fake transaction UUID → 404
    console.log('\n[Test 11] Fake transaction UUID → expect 404');
    try {
      const res = await axios.post(
        BASE_URL + '/api/ratings',
        { transaction_id: '00000000-0000-0000-0000-000000000000', ratee_id: sellerUserId, score: 4 },
        { headers: { Authorization: 'Bearer ' + buyerToken } }
      );
      console.log('FAIL — expected 404, got:', res.status);
    } catch (err) {
      const status = err.response?.status;
      if (status === 404) {
        console.log('PASS', { status, error: err.response?.data?.error });
      } else {
        console.log('FAIL — unexpected status:', status, err.response?.data);
      }
    }

    // Step 12 — Initiated transaction → 422
    console.log('\n[Test 12] Initiated transaction → expect 422');
    try {
      const res = await axios.post(
        BASE_URL + '/api/ratings',
        { transaction_id: initiatedTxId, ratee_id: sellerUserId, score: 4 },
        { headers: { Authorization: 'Bearer ' + buyerToken } }
      );
      console.log('FAIL — expected 422, got:', res.status);
    } catch (err) {
      const status = err.response?.status;
      if (status === 422) {
        console.log('PASS', { status, error: err.response?.data?.error });
      } else {
        console.log('FAIL — unexpected status:', status, err.response?.data);
      }
    }

    // Step 13 — Valid rating from buyer → 201
    console.log('\n[Test 13] Valid buyer rating → expect 201');
    try {
      const res = await axios.post(
        BASE_URL + '/api/ratings',
        {
          transaction_id: completedTxId,
          ratee_id: sellerUserId,
          score: 4,
          comment: 'Smooth transaction',
        },
        { headers: { Authorization: 'Bearer ' + buyerToken } }
      );
      if (res.status === 201) {
        ratingId = res.data.rating.rating_id;
        console.log('PASS', { rating_id: ratingId, score: res.data.rating.score });
      } else {
        console.log('FAIL — unexpected status:', res.status);
      }
    } catch (err) {
      console.log('FAIL', err.response?.data || err.message);
    }

    // Step 14 — Duplicate rating → 409
    console.log('\n[Test 14] Duplicate rating → expect 409');
    try {
      const res = await axios.post(
        BASE_URL + '/api/ratings',
        {
          transaction_id: completedTxId,
          ratee_id: sellerUserId,
          score: 4,
          comment: 'Smooth transaction',
        },
        { headers: { Authorization: 'Bearer ' + buyerToken } }
      );
      console.log('FAIL — expected 409, got:', res.status);
    } catch (err) {
      const status = err.response?.status;
      if (status === 409) {
        console.log('PASS', { status, error: err.response?.data?.error });
      } else {
        console.log('FAIL — unexpected status:', status, err.response?.data);
      }
    }

    // Step 15 — Valid rating from seller → 201
    console.log('\n[Test 15] Valid seller rating → expect 201');
    try {
      const res = await axios.post(
        BASE_URL + '/api/ratings',
        {
          transaction_id: completedTxId,
          ratee_id: buyerId,
          score: 5,
        },
        { headers: { Authorization: 'Bearer ' + sellerToken } }
      );
      if (res.status === 201) {
        console.log('PASS', { rating_id: res.data.rating.rating_id, score: res.data.rating.score });
      } else {
        console.log('FAIL — unexpected status:', res.status);
      }
    } catch (err) {
      console.log('FAIL', err.response?.data || err.message);
    }

    // Step 16 — GET ratings for seller → expect >= 1
    console.log('\n[Test 16] GET ratings for seller');
    try {
      const res = await axios.get(BASE_URL + '/api/ratings/' + sellerUserId);
      if (res.status === 200 && res.data.total_ratings >= 1 && res.data.average_score !== null) {
        console.log('PASS', { total_ratings: res.data.total_ratings, average_score: res.data.average_score });
      } else {
        console.log('FAIL', { total_ratings: res.data.total_ratings, average_score: res.data.average_score });
      }
    } catch (err) {
      console.log('FAIL', err.response?.data || err.message);
    }

    // Step 17 — GET ratings for unknown user → expect 200, empty
    console.log('\n[Test 17] GET ratings for unknown user → expect 200 with empty array');
    try {
      const res = await axios.get(BASE_URL + '/api/ratings/00000000-0000-0000-0000-000000000001');
      if (res.status === 200 && res.data.total_ratings === 0 && res.data.ratings.length === 0) {
        console.log('PASS', { total_ratings: res.data.total_ratings, ratings: [] });
      } else {
        console.log('FAIL', { total_ratings: res.data.total_ratings, count: res.data.ratings.length });
      }
    } catch (err) {
      console.log('FAIL', err.response?.data || err.message);
    }

    // Test data left in DB intentionally (matches chat/listings test pattern)
    await pool.end();
    console.log('\nDone.\n');
    process.exit(0);
  } catch (err) {
    await pool.end();
    console.error('Unexpected error:', err.message);
    process.exit(1);
  }
})();
