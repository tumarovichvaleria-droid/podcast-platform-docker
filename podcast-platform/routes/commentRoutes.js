const express = require('express');
const router = express.Router();
const commentController = require('../controllers/commentController');
const { authenticateToken, isAdmin } = require('../middleware/auth');

router.get("/", authenticateToken, isAdmin, commentController.getAllComments);
router.get('/podcast/:podcastId', commentController.getCommentsByPodcast);
router.post('/', authenticateToken, commentController.createComment);
router.put('/:id', authenticateToken, commentController.updateComment);
router.patch('/:id', authenticateToken, commentController.updateComment);
router.delete('/:id', authenticateToken, isAdmin, commentController.deleteComment);
router.post("/:id/like", authenticateToken, commentController.toggleCommentLike);
module.exports = router;