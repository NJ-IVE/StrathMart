const express = require('express');
const router = express.Router();
const multer = require('multer');
const { authenticateToken } = require('../middleware/auth');
const { uploadListingImages } = require('../middleware/uploadListings');
const {
  createListing,
  getListings,
  getListingById,
  updateListing,
  updateListingStatus,
  deleteListing,
  getMyListings,
} = require('../controllers/listingsController');

const handleUpload = (req, res, next) => {
  uploadListingImages(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'Each image must be under 5MB.' });
      }
      if (err.code === 'LIMIT_FILE_COUNT') {
        return res.status(400).json({ message: 'A maximum of 5 images may be uploaded.' });
      }
      return res.status(400).json({ message: err.message });
    }
    if (err) {
      return res.status(400).json({ message: err.message });
    }
    next();
  });
};

router.post('/',                    authenticateToken, handleUpload, createListing);
router.get('/',                     getListings);
router.get('/my',                   authenticateToken, getMyListings);
router.get('/:listingId',           getListingById);
router.put('/:listingId',           authenticateToken, updateListing);
router.patch('/:listingId/status',  authenticateToken, updateListingStatus);
router.delete('/:listingId',        authenticateToken, deleteListing);

module.exports = router;
