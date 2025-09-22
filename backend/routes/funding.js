const express = require('express');
const router = express.Router();
const fundingController = require('../controllers/fundingController');
const { authenticateToken } = require('../middlewares/auth');
const { canFund } = require('../middlewares/kyc');
const { validateFunding, validateObjectId, validatePagination } = require('../middlewares/validation');

// Protected routes
router.post('/', authenticateToken, canFund, validateFunding, fundingController.createFunding);
router.post('/confirm-payment', authenticateToken, fundingController.confirmPayment);
router.get('/history', authenticateToken, validatePagination, fundingController.getFundingHistory);
router.get('/idea/:ideaId', validateObjectId('ideaId'), validatePagination, fundingController.getIdeaFundings);
router.post('/:fundingId/milestone/:milestoneId/release', authenticateToken, validateObjectId('fundingId'), fundingController.releaseMilestone);
router.post('/:fundingId/refund', authenticateToken, validateObjectId('fundingId'), fundingController.requestRefund);
router.get('/stats', authenticateToken, fundingController.getFundingStats);

module.exports = router;
