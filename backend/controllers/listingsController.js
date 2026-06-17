const { pool } = require('../config/db');
const cloudinary = require('../config/cloudinary');

const VALID_CONDITIONS = ['new', 'used', 'refurbished'];
const VALID_STATUS_TRANSITIONS = {
  draft: ['active'],
  active: ['sold', 'removed'],
  sold: [],
  removed: [],
};

const resolveCallerSellerId = async (userId) => {
  const r = await pool.query('SELECT seller_id FROM sellers WHERE user_id = $1', [userId]);
  if (r.rows.length === 0) return null;
  return r.rows[0].seller_id;
};

const fetchAndVerifyOwnership = async (listingId, callerSellerId) => {
  const r = await pool.query('SELECT * FROM listings WHERE listing_id = $1', [listingId]);
  if (r.rows.length === 0) return { error: 404, message: 'Listing not found.' };
  if (r.rows[0].seller_id !== callerSellerId) return { error: 403, message: 'Access denied.' };
  return { listing: r.rows[0] };
};

async function uploadImagesToCloudinary(files) {
  if (!files || files.length === 0) return [];
  const uploads = files.map(
    (file) =>
      new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: 'strathmart/listings', resource_type: 'image' },
          (error, result) => {
            if (error) reject(error);
            else resolve(result.secure_url);
          }
        );
        stream.end(file.buffer);
      })
  );
  return Promise.all(uploads);
}

exports.createListing = async (req, res) => {
  try {
    if (req.user.role !== 'seller') {
      return res.status(403).json({ message: 'Only verified sellers may create listings.' });
    }

    const sellerResult = await pool.query(
      'SELECT seller_id, can_publish FROM sellers WHERE user_id = $1',
      [req.user.id]
    );
    if (sellerResult.rows.length === 0) {
      return res.status(403).json({ message: 'Seller account not found.' });
    }
    if (sellerResult.rows[0].can_publish === false) {
      return res.status(403).json({ message: 'Security deposit required before creating listings.' });
    }
    const sellerId = sellerResult.rows[0].seller_id;

    const { title, description, price, category, condition, category_params } = req.body;

    if (!title || !description || !price || !category || !condition) {
      return res.status(400).json({ message: 'title, description, price, category, and condition are required.' });
    }
    if (isNaN(Number(price)) || Number(price) <= 0) {
      return res.status(400).json({ message: 'price must be a positive number.' });
    }
    if (!VALID_CONDITIONS.includes(condition)) {
      return res.status(400).json({ message: 'condition must be one of: new, used, refurbished.' });
    }

    const images = await uploadImagesToCloudinary(req.files);

    let categoryParams = {};
    if (category_params) {
      if (typeof category_params === 'string') {
        try {
          categoryParams = JSON.parse(category_params);
        } catch {
          return res.status(400).json({ message: 'category_params must be valid JSON.' });
        }
      } else if (typeof category_params === 'object') {
        categoryParams = category_params;
      }
    }

    const result = await pool.query(
      `INSERT INTO listings (seller_id, title, description, price, category, condition, category_params, images, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'draft') RETURNING *`,
      [
        sellerId,
        title,
        description,
        Number(price),
        category,
        condition,
        JSON.stringify(categoryParams),
        JSON.stringify(images),
      ]
    );

    return res.status(201).json({ message: 'Listing created successfully.', listing: result.rows[0] });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

exports.getListings = async (req, res) => {
  try {
    const { category, search, minPrice, maxPrice } = req.query;

    const conditions = ["l.status = 'active'"];
    const params = [];
    let counter = 1;

    if (category) {
      conditions.push(`l.category = $${counter}`);
      params.push(category);
      counter++;
    }
    if (search) {
      conditions.push(`(l.title ILIKE $${counter} OR l.description ILIKE $${counter + 1})`);
      params.push('%' + search + '%', '%' + search + '%');
      counter += 2;
    }
    if (minPrice) {
      conditions.push(`l.price >= $${counter}`);
      params.push(Number(minPrice));
      counter++;
    }
    if (maxPrice) {
      conditions.push(`l.price <= $${counter}`);
      params.push(Number(maxPrice));
      counter++;
    }

    const query = `SELECT l.*, u.full_name AS seller_name, u.user_id AS seller_user_id, s.can_publish, s.verification_status
                   FROM listings l
                   JOIN sellers s ON l.seller_id = s.seller_id
                   JOIN users u ON s.user_id = u.user_id
                   WHERE ${conditions.join(' AND ')}
                   ORDER BY l.created_at DESC`;

    const result = await pool.query(query, params);

    return res.status(200).json({ listings: result.rows });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

exports.getListingById = async (req, res) => {
  try {
    const { listingId } = req.params;

    const result = await pool.query(
      `SELECT l.*, u.full_name AS seller_name, u.user_id AS seller_user_id, s.can_publish, s.verification_status
       FROM listings l
       JOIN sellers s ON l.seller_id = s.seller_id
       JOIN users u ON s.user_id = u.user_id
       WHERE l.listing_id = $1 AND l.status = 'active'`,
      [listingId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Listing not found.' });
    }

    return res.status(200).json({ listing: result.rows[0] });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

exports.updateListing = async (req, res) => {
  try {
    if (req.user.role !== 'seller') {
      return res.status(403).json({ message: 'Only sellers may update listings.' });
    }

    const callerSellerId = await resolveCallerSellerId(req.user.id);
    if (!callerSellerId) {
      return res.status(403).json({ message: 'Seller account not found.' });
    }

    const { listingId } = req.params;
    const ownership = await fetchAndVerifyOwnership(listingId, callerSellerId);
    if (ownership.error) {
      return res.status(ownership.error).json({ message: ownership.message });
    }

    const { title, description, price, category, condition, category_params } = req.body;

    if (condition !== undefined && !VALID_CONDITIONS.includes(condition)) {
      return res.status(400).json({ message: 'condition must be one of: new, used, refurbished.' });
    }

    const setClauses = [];
    const params = [];
    let idx = 1;

    if (title !== undefined)       { setClauses.push(`title = $${idx}`);       params.push(title);       idx++; }
    if (description !== undefined) { setClauses.push(`description = $${idx}`); params.push(description); idx++; }
    if (category !== undefined)    { setClauses.push(`category = $${idx}`);    params.push(category);    idx++; }

    if (price !== undefined) {
      if (isNaN(Number(price)) || Number(price) <= 0) {
        return res.status(400).json({ message: 'price must be a positive number.' });
      }
      setClauses.push(`price = $${idx}`);
      params.push(Number(price));
      idx++;
    }

    if (condition !== undefined) {
      setClauses.push(`condition = $${idx}`);
      params.push(condition);
      idx++;
    }

    if (category_params !== undefined) {
      let parsed = {};
      if (typeof category_params === 'string') {
        try {
          parsed = JSON.parse(category_params);
        } catch {
          return res.status(400).json({ message: 'category_params must be valid JSON.' });
        }
      } else if (typeof category_params === 'object') {
        parsed = category_params;
      }
      setClauses.push(`category_params = $${idx}`);
      params.push(JSON.stringify(parsed));
      idx++;
    }

    setClauses.push('updated_at = NOW()');

    if (setClauses.length === 1) {
      return res.status(400).json({ message: 'No valid fields provided for update.' });
    }

    params.push(listingId);
    const result = await pool.query(
      `UPDATE listings SET ${setClauses.join(', ')} WHERE listing_id = $${idx} RETURNING *`,
      params
    );

    return res.status(200).json({ message: 'Listing updated.', listing: result.rows[0] });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

exports.updateListingStatus = async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      const { listingId } = req.params;
      const { status } = req.body;
      const listing = await pool.query('SELECT * FROM listings WHERE listing_id = $1', [listingId]);
      if (listing.rows.length === 0) return res.status(404).json({ error: 'Listing not found.' });
      const current = listing.rows[0];
      const VALID_TRANSITIONS = { draft: ['active'], active: ['sold', 'removed'], sold: [], removed: [] };
      if (!VALID_TRANSITIONS[current.status]?.includes(status)) {
        return res.status(400).json({ error: `Cannot transition from ${current.status} to ${status}.` });
      }
      const updated = await pool.query(
        'UPDATE listings SET status = $1, updated_at = NOW() WHERE listing_id = $2 RETURNING *',
        [status, listingId]
      );
      return res.status(200).json({ message: 'Listing status updated.', listing: updated.rows[0] });
    }

    if (req.user.role !== 'seller') {
      return res.status(403).json({ message: 'Only sellers may update listings.' });
    }

    const callerSellerId = await resolveCallerSellerId(req.user.id);
    if (!callerSellerId) {
      return res.status(403).json({ message: 'Seller account not found.' });
    }

    const { listingId } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ message: 'status is required.' });
    }

    const ownership = await fetchAndVerifyOwnership(listingId, callerSellerId);
    if (ownership.error) {
      return res.status(ownership.error).json({ message: ownership.message });
    }

    const listing = ownership.listing;
    const allowedTransitions = VALID_STATUS_TRANSITIONS[listing.status];

    if (!allowedTransitions.includes(status)) {
      return res.status(400).json({ message: `Cannot transition status from '${listing.status}' to '${status}'.` });
    }

    const result = await pool.query(
      `UPDATE listings SET status = $1, updated_at = NOW() WHERE listing_id = $2 RETURNING *`,
      [status, listingId]
    );

    return res.status(200).json({ message: 'Listing status updated.', listing: result.rows[0] });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

exports.deleteListing = async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      const { listingId } = req.params;
      const listing = await pool.query('SELECT listing_id FROM listings WHERE listing_id = $1', [listingId]);
      if (listing.rows.length === 0) return res.status(404).json({ error: 'Listing not found.' });
      await pool.query('DELETE FROM listings WHERE listing_id = $1', [listingId]);
      return res.status(200).json({ message: 'Listing deleted by admin.' });
    }

    if (req.user.role !== 'seller') {
      return res.status(403).json({ message: 'Only sellers may delete listings.' });
    }

    const callerSellerId = await resolveCallerSellerId(req.user.id);
    if (!callerSellerId) {
      return res.status(403).json({ message: 'Seller account not found.' });
    }

    const { listingId } = req.params;
    const ownership = await fetchAndVerifyOwnership(listingId, callerSellerId);
    if (ownership.error) {
      return res.status(ownership.error).json({ message: ownership.message });
    }

    const listing = ownership.listing;
    if (listing.status === 'removed') {
      return res.status(400).json({ message: 'Listing is already removed.' });
    }

    const result = await pool.query(
      `UPDATE listings SET status = 'removed', updated_at = NOW() WHERE listing_id = $1 RETURNING listing_id, status`,
      [listingId]
    );

    return res.status(200).json({ message: 'Listing removed successfully.', listing: result.rows[0] });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

exports.getMyListings = async (req, res) => {
  try {
    if (req.user.role !== 'seller') {
      return res.status(403).json({ message: 'Only sellers may access this route.' });
    }

    const sellerId = await resolveCallerSellerId(req.user.id);
    if (!sellerId) {
      return res.status(403).json({ message: 'Seller account not found.' });
    }

    const result = await pool.query(
      `SELECT * FROM listings WHERE seller_id = $1 ORDER BY created_at DESC`,
      [sellerId]
    );

    return res.status(200).json({ listings: result.rows });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};
