require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const daraja = require('./daraja');
(async () => {
  try {
    console.log('[test] Fetching Daraja access token...');
    const token = await daraja.getAccessToken();
    console.log('[test] Token received — first 20 chars:', token.slice(0, 20) + '...');
    console.log('[test] OAuth OK');
  } catch (err) {
    console.error('[test] OAuth FAILED:', err.message);
  }
})();
