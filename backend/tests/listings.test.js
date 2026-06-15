const axios = require('axios');

const BASE_URL = 'http://localhost:5000';

(async () => {
  try {
    let token;
    let listingId;

    // Step 1 — Login as Brian
    console.log('\n[Test 1] Login as Brian');
    try {
      const res = await axios.post(BASE_URL + '/api/auth/login', {
        email: 'brian.otieno@strathmore.edu',
        password: 'Test@1234',
      });
      token = res.data.token;
      console.log('PASS', { token_preview: token.slice(0, 20) + '...' });
    } catch (err) {
      console.error('FAIL — could not login:', err.response?.data || err.message);
      process.exit(1);
    }

    // Step 2 — Create fresh listing
    console.log('\n[Test 2] Create fresh listing');
    try {
      const res = await axios.post(
        BASE_URL + '/api/listings',
        {
          title: 'Idempotent Test Listing',
          description: 'Auto-created by test runner — safe to remove',
          price: 500,
          category: 'books',
          condition: 'used',
        },
        { headers: { Authorization: 'Bearer ' + token } }
      );
      if (res.status === 201) {
        listingId = res.data.listing.listing_id;
        console.log('PASS', { listingId });
      } else {
        console.log('FAIL — unexpected status:', res.status, res.data);
        process.exit(1);
      }
    } catch (err) {
      console.log('FAIL', err.response?.data || err.message);
      process.exit(1);
    }

    // Step 3 — Publish the listing (draft → active)
    console.log('\n[Test 3] Publish listing (draft → active)');
    try {
      const res = await axios.patch(
        `${BASE_URL}/api/listings/${listingId}/status`,
        { status: 'active' },
        { headers: { Authorization: 'Bearer ' + token } }
      );
      if (res.status === 200) {
        console.log('PASS', { status: res.data.listing?.status });
      } else {
        console.log('FAIL — unexpected status:', res.status, res.data);
      }
    } catch (err) {
      console.log('FAIL', err.response?.data || err.message);
    }

    // Step 4 — Public feed now shows it
    console.log('\n[Test 4] Public feed shows active listing');
    try {
      const res = await axios.get(BASE_URL + '/api/listings');
      if (res.status === 200 && res.data.listings.length >= 1) {
        console.log('PASS', { count: res.data.listings.length });
      } else {
        console.log('FAIL — expected >= 1 listing, got:', res.data.listings.length);
      }
    } catch (err) {
      console.log('FAIL', err.response?.data || err.message);
    }

    // Step 5 — Invalid status transition (active → draft)
    console.log('\n[Test 5] Invalid status transition (active → draft)');
    try {
      const res = await axios.patch(
        `${BASE_URL}/api/listings/${listingId}/status`,
        { status: 'draft' },
        { headers: { Authorization: 'Bearer ' + token } }
      );
      console.log('FAIL — expected 400, got:', res.status);
    } catch (err) {
      const status = err.response?.status;
      if (status === 400) {
        console.log('PASS', { status, message: err.response?.data?.message });
      } else {
        console.log('FAIL — unexpected status:', status, err.response?.data);
      }
    }

    // Step 6 — Invalid condition on PUT
    console.log('\n[Test 6] Invalid condition on PUT');
    try {
      const res = await axios.put(
        `${BASE_URL}/api/listings/${listingId}`,
        { condition: 'ancient' },
        { headers: { Authorization: 'Bearer ' + token } }
      );
      console.log('FAIL — expected 400, got:', res.status);
    } catch (err) {
      const status = err.response?.status;
      if (status === 400) {
        console.log('PASS', { status, message: err.response?.data?.message });
      } else {
        console.log('FAIL — unexpected status:', status, err.response?.data);
      }
    }

    // Step 7 — Soft delete (active → removed)
    console.log('\n[Test 7] Soft delete listing');
    try {
      const res = await axios.delete(
        `${BASE_URL}/api/listings/${listingId}`,
        { headers: { Authorization: 'Bearer ' + token } }
      );
      if (res.status === 200) {
        console.log('PASS', { status: res.data.listing?.status });
      } else {
        console.log('FAIL — unexpected status:', res.status, res.data);
      }
    } catch (err) {
      console.log('FAIL', err.response?.data || err.message);
    }

    // Step 8 — Confirm listing is gone from public feed
    console.log('\n[Test 8] Listing gone from public feed (expect 404)');
    try {
      const res = await axios.get(`${BASE_URL}/api/listings/${listingId}`);
      console.log('FAIL — expected 404, got:', res.status);
    } catch (err) {
      const status = err.response?.status;
      if (status === 404) {
        console.log('PASS', { status });
      } else {
        console.log('FAIL — unexpected status:', status, err.response?.data);
      }
    }

    console.log('\nDone.\n');
  } catch (err) {
    console.error('Unexpected error:', err.message);
  }
})();
