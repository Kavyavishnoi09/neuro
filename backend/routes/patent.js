const express = require('express');
const router = express.Router();
const patentController = require('../controllers/patentController');
const { authenticateToken, requireAdmin } = require('../middlewares/auth');
const { canFilePatent } = require('../middlewares/kyc');
const { validatePatentRequest, validateObjectId, validatePagination } = require('../middlewares/validation');

// User routes
router.post('/request', authenticateToken, canFilePatent, validatePatentRequest, patentController.requestPatent);
router.get('/user', authenticateToken, validatePagination, patentController.getUserPatents);
router.get('/:id', validateObjectId('id'), patentController.getPatent);
router.post('/pay-fees', authenticateToken, patentController.payPatentFees);
router.post('/confirm-payment', authenticateToken, patentController.confirmPatentPayment);

// Admin/Attorney routes
router.put('/:patentId/assign-attorney', authenticateToken, requireAdmin, validateObjectId('patentId'), patentController.assignAttorney);
router.put('/:patentId/status', authenticateToken, requireAdmin, validateObjectId('patentId'), patentController.updatePatentStatus);
router.post('/:patentId/office-action', authenticateToken, requireAdmin, validateObjectId('patentId'), patentController.addOfficeAction);
router.get('/stats/overview', authenticateToken, requireAdmin, patentController.getPatentStats);

module.exports = router;
