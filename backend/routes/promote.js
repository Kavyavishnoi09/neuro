const express = require('express');
const router = express.Router();
const promotionController = require('../controllers/promotionController');
const { authenticateToken, requireAdmin } = require('../middlewares/auth');
const { canPromote } = require('../middlewares/kyc');
const { validatePromotion, validateObjectId, validatePagination } = require('../middlewares/validation');

// User routes
router.post('/', authenticateToken, canPromote, validatePromotion, promotionController.createPromotion);
router.post('/confirm-payment', authenticateToken, promotionController.confirmPayment);
router.get('/user', authenticateToken, validatePagination, promotionController.getUserPromotions);
router.get('/active', promotionController.getActivePromotions);
router.get('/stats', authenticateToken, promotionController.getPromotionStats);

// Promotion management
router.get('/:id', validateObjectId('id'), promotionController.getPromotion);
router.put('/:id/pause', authenticateToken, validateObjectId('id'), promotionController.pausePromotion);
router.put('/:id/resume', authenticateToken, validateObjectId('id'), promotionController.resumePromotion);
router.get('/:id/analytics', authenticateToken, validateObjectId('id'), promotionController.getAnalytics);

// Admin routes
router.put('/:id/performance', authenticateToken, requireAdmin, validateObjectId('id'), promotionController.updatePerformance);

module.exports = router;
