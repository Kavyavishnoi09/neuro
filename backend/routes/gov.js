const express = require('express');
const router = express.Router();
const govController = require('../controllers/govController');
const { authenticateToken, requireGovOfficial } = require('../middlewares/auth');
const { validateObjectId, validatePagination } = require('../middlewares/validation');

// All routes require government official role
router.use(authenticateToken, requireGovOfficial);

// Dashboard and overview
router.get('/dashboard', govController.getDashboard);
router.get('/compliance-report', govController.getComplianceReport);

// Ideas management
router.get('/ideas/vetted', validatePagination, govController.getVettedIdeas);
router.put('/ideas/:ideaId/verify', validateObjectId('ideaId'), govController.verifyIdea);

// Analytics
router.get('/analytics/funding', govController.getFundingAnalytics);
router.get('/analytics/patents', govController.getPatentAnalytics);
router.get('/analytics/users', govController.getUserAnalytics);

// Audit and compliance
router.get('/audit-logs', validatePagination, govController.getAuditLogs);
router.post('/pilot-request', validateObjectId('ideaId'), govController.requestPilot);

module.exports = router;
