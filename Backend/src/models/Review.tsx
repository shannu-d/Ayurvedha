import mongoose, { Document, Schema } from 'mongoose';
import { Product } from './Product';

export interface IReview extends Document {
    product: mongoose.Types.ObjectId;
    user: mongoose.Types.ObjectId;
    userName: string;
    rating: number;
    comment: string;
    createdAt: Date;
    updatedAt: Date;
}

const reviewSchema = new Schema<IReview>(
    {
        product: {
            type: Schema.Types.ObjectId,
            ref: 'Product',
            required: true,
        },
        user: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        userName: {
            type: String,
            required: true,
        },
        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5,
        },
        comment: {
            type: String,
            required: true,
            trim: true,
            maxlength: 500,
        },
    },
    {
        timestamps: true,
    }
);

// Prevent user from submitting more than one review per product
reviewSchema.index({ product: 1, user: 1 }, { unique: true });

// Static method to calculate average rating and update product
reviewSchema.statics.calcAverageRatings = async function (productId: mongoose.Types.ObjectId) {
    const stats = await this.aggregate([
        {
            $match: { product: productId },
        },
        {
            $group: {
                _id: '$product',
                nRating: { $sum: 1 },
                avgRating: { $avg: '$rating' },
            },
        },
    ]);

    if (stats.length > 0) {
        await Product.findByIdAndUpdate(productId, {
            numReviews: stats[0].nRating,
            rating: Math.round(stats[0].avgRating * 10) / 10, // Round to 1 decimal
        });
    } else {
        await Product.findByIdAndUpdate(productId, {
            numReviews: 0,
            rating: 0,
        });
    }
};

// Call calcAverageRatings after save
reviewSchema.post('save', async function () {
    await (this.constructor as any).calcAverageRatings(this.product);
});

// Call calcAverageRatings after delete
reviewSchema.post('findOneAndDelete', async function (doc) {
    if (doc) {
        await (doc.constructor as any).calcAverageRatings(doc.product);
    }
});

export const Review = mongoose.model<IReview>('Review', reviewSchema);
