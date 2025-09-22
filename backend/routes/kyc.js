const express = require('express');
const router = express.Router();
const multer = require('multer');
const kycController = require('../controllers/kycController');
const { authenticateToken, requireAdmin } = require('../middlewares/auth');
const { validateKYCStart, validateObjectId, validatePagination } = require('../middlewares/validation');

// Configure multer for document uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only images and PDF files are allowed'), false);
    }
  }
});

// User routes
router.post('/start', authenticateToken, validateKYCStart, kycController.startKYC);
router.post('/upload-document', authenticateToken, upload.single('document'), kycController.uploadDocuments);
router.post('/verify-aadhaar', authenticateToken, kycController.verifyAadhaar);
router.post('/verify-pan', authenticateToken, kycController.verifyPAN);
router.get('/status', authenticateToken, kycController.getKYCStatus);

// Admin routes
router.get('/pending', authenticateToken, requireAdmin, validatePagination, kycController.getPendingKYC);
router.put('/verify/:userId', authenticateToken, requireAdmin, validateObjectId('userId'), kycController.adminVerifyKYC);

module.exports = router;
