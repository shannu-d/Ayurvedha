import { Request, Response } from 'express';
import { Review } from '../models/Review';
import { Product } from '../models/Product';
import mongoose from 'mongoose';

export const reviewController = {
    /**
     * POST /api/reviews/:productId
     * Create or update a review for a product
     */
    async createReview(req: Request, res: Response): Promise<void> {
        try {
            const { productId } = req.params;
            const { rating, comment } = req.body;
            const userId = req.user?.id;

            if (!userId) {
                res.status(401).json({ message: 'User not authenticated' });
                return;
            }

            const user = await mongoose.model('User').findById(userId);
            if (!user) {
                res.status(404).json({ message: 'User not found' });
                return;
            }
            const userName = user.name;

            const product = await Product.findById(productId);
            if (!product) {
                res.status(404).json({ message: 'Product not found' });
                return;
            }

            // Check if user already reviewed this product
            const existingReview = await Review.findOne({ product: productId, user: userId });

            if (existingReview) {
                // Update existing review
                existingReview.rating = Number(rating);
                existingReview.comment = comment;
                await existingReview.save();
                res.status(200).json({ message: 'Review updated successfully', review: existingReview });
            } else {
                // Create new review
                const review = await Review.create({
                    product: productId,
                    user: userId,
                    userName: userName,
                    rating: Number(rating),
                    comment,
                });
                res.status(201).json({ message: 'Review added successfully', review });
            }
        } catch (error) {
            console.error('Error creating review:', error);
            res.status(500).json({ message: 'Failed to add review' });
        }
    },

    /**
     * GET /api/reviews/:productId
     * Get all reviews for a specific product
     */
    async getProductReviews(req: Request, res: Response): Promise<void> {
        try {
            const productId = req.params.productId as string;

            if (!mongoose.Types.ObjectId.isValid(productId)) {
                res.status(400).json({ message: 'Invalid product ID' });
                return;
            }

            const reviews = await Review.find({ product: productId as string }).sort({ createdAt: -1 });

            res.status(200).json({ reviews });
        } catch (error) {
            console.error('Error fetching reviews:', error);
            res.status(500).json({ message: 'Failed to fetch reviews' });
        }
    },

    /**
     * DELETE /api/reviews/:reviewId
     * Delete a review
     */
    async deleteReview(req: Request, res: Response): Promise<void> {
        try {
            const { reviewId } = req.params;
            const userId = req.user?.id;

            if (!userId) {
                res.status(401).json({ message: 'User not authenticated' });
                return;
            }

            const review = await Review.findById(reviewId);

            if (!review) {
                res.status(404).json({ message: 'Review not found' });
                return;
            }

            // Ensure user owns the review (or is an admin)
            if (review.user.toString() !== userId && req.user?.role !== 'admin') {
                res.status(403).json({ message: 'Not authorized to delete this review' });
                return;
            }

            // Mongoose 6+ method to trigger standard 'remove' hooks or use Model.findByIdAndDelete and call hook
            await Review.findByIdAndDelete(reviewId);
            // findOneAndDelete hook in Review.tsx handles the rating recalculation automatically.

            res.status(200).json({ message: 'Review deleted successfully' });
        } catch (error) {
            console.error('Error deleting review:', error);
            res.status(500).json({ message: 'Failed to delete review' });
        }
    },
};
