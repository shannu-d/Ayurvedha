import { Router } from 'express';
import { reviewController } from '../controllers/reviewController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Get all reviews for a product (public)
router.get('/:productId', reviewController.getProductReviews);

// Add or update a review (requires login)
router.post('/:productId', authMiddleware, reviewController.createReview);

// Delete a review (requires login, must own review)
router.delete('/:reviewId', authMiddleware, reviewController.deleteReview);

export default router;
