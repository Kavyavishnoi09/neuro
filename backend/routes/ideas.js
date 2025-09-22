const express = require('express');
const router = express.Router();
const multer = require('multer');
const ideaController = require('../controllers/ideaController');
const { authenticateToken, optionalAuth } = require('../middlewares/auth');
const { validateIdeaCreation, validateIdeaUpdate, validateObjectId, validatePagination } = require('../middlewares/validation');

// Configure multer for video uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Only video files are allowed'), false);
    }
  }
});

// Public routes
router.get('/', validatePagination, optionalAuth, ideaController.getIdeas);
router.get('/:id', validateObjectId('id'), optionalAuth, ideaController.getIdeaById);
router.get('/user/:userId', validateObjectId('userId'), validatePagination, optionalAuth, ideaController.getUserIdeas);

// Protected routes
router.post('/', authenticateToken, upload.single('video'), validateIdeaCreation, ideaController.createIdea);
router.put('/:id', authenticateToken, validateObjectId('id'), validateIdeaUpdate, ideaController.updateIdea);
router.delete('/:id', authenticateToken, validateObjectId('id'), ideaController.deleteIdea);

// Engagement routes
router.post('/:id/comments', authenticateToken, validateObjectId('id'), ideaController.addComment);
router.post('/:id/like', authenticateToken, validateObjectId('id'), ideaController.toggleLike);
router.post('/:id/join-team', authenticateToken, validateObjectId('id'), ideaController.joinTeam);

module.exports = router;
