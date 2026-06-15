require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const axios = require('axios');

const tokenCache = {
  accessToken: null,
  expiresAt: 0,
};

const formatPhone = (phone) => {
  let p = phone.replace(/[\s-]/g, '');
  if (p.startsWith('+254')) {
    p = p.slice(1);
  } else if (p.startsWith('0')) {
    p = '254' + p.slice(1);
  }
  if (!/^254\d{9}$/.test(p)) {
    throw new Error('Invalid Kenyan phone number');
  }
  return p;
};

const getTimestampAndPassword = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const timestamp =
    now.getUTCFullYear().toString() +
    pad(now.getUTCMonth() + 1) +
    pad(now.getUTCDate()) +
    pad(now.getUTCHours()) +
    pad(now.getUTCMinutes()) +
    pad(now.getUTCSeconds());
  const shortcode = process.env.MPESA_SHORTCODE;
  const passkey = process.env.MPESA_PASSKEY;
  const password = Buffer.from(shortcode + passkey + timestamp).toString('base64');
  return { timestamp, password };
};

exports.getAccessToken = async () => {
  if (process.env.MPESA_TEST_TOKEN) {
    return process.env.MPESA_TEST_TOKEN;
  }

  if (tokenCache.accessToken && Date.now() < tokenCache.expiresAt - 60000) {
    return tokenCache.accessToken;
  }

  const consumerKey = process.env.MPESA_CONSUMER_KEY;
  const consumerSecret = process.env.MPESA_CONSUMER_SECRET;
  const credentials = Buffer.from(consumerKey + ':' + consumerSecret).toString('base64');

  try {
    const response = await axios.get(
      'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials',
      { headers: { Authorization: 'Basic ' + credentials, 'User-Agent': 'Mozilla/5.0 (compatible; StrathMart/1.0)' } }
    );
    tokenCache.accessToken = response.data.access_token;
    tokenCache.expiresAt = Date.now() + response.data.expires_in * 1000;
    return tokenCache.accessToken;
  } catch (err) {
    throw new Error('Daraja OAuth failed: ' + (err.response ? err.response.status : err.message));
  }
};

exports.stkPush = async (phone, amount, callbackUrl, accountRef, description) => {
  const formattedPhone = formatPhone(phone);
  const accessToken = await exports.getAccessToken();
  const shortcode = process.env.MPESA_SHORTCODE;
  const { timestamp, password } = getTimestampAndPassword();

  try {
    const response = await axios.post(
      'https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest',
      {
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: Math.round(amount),
        PartyA: formattedPhone,
        PartyB: shortcode,
        PhoneNumber: formattedPhone,
        CallBackURL: callbackUrl,
        AccountReference: accountRef,
        TransactionDesc: description,
      },
      { headers: { Authorization: 'Bearer ' + accessToken } }
    );
    return response.data;
  } catch (err) {
    throw new Error('STK Push failed: ' + (err.response ? JSON.stringify(err.response.data) : err.message));
  }
};

exports.b2cDisbursement = async (phone, amount, occasion, remarks) => {
  const formattedPhone = formatPhone(phone);
  const accessToken = await exports.getAccessToken();
  const shortcode = process.env.MPESA_SHORTCODE;

  try {
    const response = await axios.post(
      'https://sandbox.safaricom.co.ke/mpesa/b2c/v1/paymentrequest',
      {
        InitiatorName: process.env.MPESA_B2C_INITIATOR_NAME,
        SecurityCredential: process.env.MPESA_B2C_SECURITY_CREDENTIAL,
        CommandID: 'BusinessPayment',
        Amount: Math.round(amount),
        PartyA: shortcode,
        PartyB: formattedPhone,
        Remarks: remarks,
        Occasion: occasion,
        QueueTimeOutURL: process.env.MPESA_B2C_QUEUE_TIMEOUT_URL,
        ResultURL: process.env.MPESA_B2C_RESULT_URL,
      },
      { headers: { Authorization: 'Bearer ' + accessToken } }
    );
    return response.data;
  } catch (err) {
    throw new Error('B2C disbursement failed: ' + (err.response ? JSON.stringify(err.response.data) : err.message));
  }
};

exports.queryTransactionStatus = async (checkoutRequestId) => {
  const accessToken = await exports.getAccessToken();
  const shortcode = process.env.MPESA_SHORTCODE;
  const callbackUrl = process.env.MPESA_CALLBACK_URL;
  const { timestamp, password } = getTimestampAndPassword();

  try {
    const response = await axios.post(
      'https://sandbox.safaricom.co.ke/mpesa/transactionstatus/v1/query',
      {
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        CheckoutRequestID: checkoutRequestId,
        ResultURL: callbackUrl,
        QueueTimeOutURL: callbackUrl,
      },
      { headers: { Authorization: 'Bearer ' + accessToken } }
    );
    return response.data;
  } catch (err) {
    throw new Error('Status query failed: ' + (err.response ? JSON.stringify(err.response.data) : err.message));
  }
};
