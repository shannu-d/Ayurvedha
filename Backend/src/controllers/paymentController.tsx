import { Request, Response } from 'express';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import { env } from '../config/env';
import { Order } from '../models/Order';
import { Product } from '../models/Product';
import { User } from '../models/User';
import { emailService } from '../services/emailService';
import { twilioService } from '../services/twilioService';

// Helper: create Razorpay instance (lazy, so env is always fresh)
const getRazorpay = () => new Razorpay({
    key_id: env.RAZORPAY_KEY_ID,
    key_secret: env.RAZORPAY_KEY_SECRET,
});

// ── Shared helper: validate items & calculate total ───────────────────────────
async function resolveItems(items: any[]) {
    let total = 0;
    const resolvedItems = [];
    for (const item of items) {
        const product = await Product.findById(item.productId || item.product?._id);
        if (!product) throw new Error(`Product not found: ${item.productId || item.product?._id}`);
        if (product.stock < item.quantity) throw new Error(`Insufficient stock for ${product.name}`);
        resolvedItems.push({
            productId: product._id,
            name: product.name,
            image: product.image,
            price: product.price,
            quantity: item.quantity,
        });
        total += product.price * item.quantity;
    }
    return { resolvedItems, total };
}

// ── Send confirmation notifications (email + Twilio call) ─────────────────────
async function sendOrderNotifications(options: {
    userId: string;
    order: any;
    shippingAddress: any;
    paymentMethod: 'razorpay' | 'cod';
}) {
    try {
        const dbUser = await User.findById(options.userId);
        if (!dbUser) return;

        // 1. Order confirmation email
        await emailService.sendOrderConfirmation({
            email: dbUser.email,
            name: dbUser.name,
            orderId: options.order._id.toString(),
            items: options.order.items,
            total: options.order.total,
            paymentMethod: options.paymentMethod,
            shippingAddress: options.shippingAddress,
        });

        // 2. Twilio voice call (only if user has a phone number stored)
        const phone = (dbUser as any).phone;
        if (phone) {
            await twilioService.makeOrderConfirmationCall({
                toPhoneNumber: phone,
                customerName: dbUser.name,
                orderId: options.order._id.toString(),
                total: options.order.total,
                paymentMethod: options.paymentMethod,
            });
        } else {
            console.log('ℹ️  No phone number on user profile — skipping Twilio call');
        }
    } catch (err) {
        // All notifications are non-fatal
        console.error('Notification error (non-fatal):', err);
    }
}

export const paymentController = {
    /**
     * POST /api/payments/create-order
     * Creates a Razorpay payment order to initiate the checkout modal.
     */
    async createRazorpayOrder(req: Request, res: Response): Promise<void> {
        try {
            const { items } = req.body;
            if (!items || items.length === 0) {
                res.status(400).json({ message: 'No items provided' });
                return;
            }

            const { total } = await resolveItems(items);
            const amountInPaise = Math.round(total * 100); // Razorpay uses paise (₹1 = 100 paise)

            const options = {
                amount: amountInPaise,
                currency: 'INR',
                receipt: `receipt_${Date.now()}`,
            };

            const razorpay = getRazorpay();
            const razorpayOrder = await razorpay.orders.create(options);

            res.status(200).json({
                razorpayOrderId: razorpayOrder.id,
                amount: razorpayOrder.amount,
                currency: razorpayOrder.currency,
                keyId: env.RAZORPAY_KEY_ID,
            });
        } catch (error: any) {
            console.error('Create Razorpay order error:', error);
            res.status(500).json({ message: error.message || 'Failed to create payment order' });
        }
    },

    /**
     * POST /api/payments/verify
     * Verifies Razorpay HMAC signature, then creates the DB order.
     */
    async verifyAndCreateOrder(req: Request, res: Response): Promise<void> {
        try {
            const userId = (req as any).user?.id;
            const {
                razorpay_order_id,
                razorpay_payment_id,
                razorpay_signature,
                items,
                shippingAddress,
            } = req.body;

            // 1. Verify HMAC signature
            const body = razorpay_order_id + '|' + razorpay_payment_id;
            const expectedSignature = crypto
                .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
                .update(body)
                .digest('hex');

            if (expectedSignature !== razorpay_signature) {
                res.status(400).json({ message: 'Payment verification failed — invalid signature' });
                return;
            }

            // 2. Resolve items & deduct stock
            const { resolvedItems, total } = await resolveItems(items);
            for (const item of resolvedItems) {
                await Product.findByIdAndUpdate(item.productId, { $inc: { stock: -item.quantity } });
            }

            // 3. Create the order
            const order = await Order.create({
                user: userId,
                items: resolvedItems,
                shippingAddress,
                total,
                status: 'Processing',
                paymentMethod: 'razorpay',
                paymentStatus: 'Paid',
                razorpayOrderId: razorpay_order_id,
                razorpayPaymentId: razorpay_payment_id,
            });

            // 4. Send notifications (non-blocking)
            sendOrderNotifications({ userId, order, shippingAddress, paymentMethod: 'razorpay' });

            res.status(201).json({ message: 'Payment verified. Order placed!', order });
        } catch (error: any) {
            console.error('Verify payment error:', error);
            res.status(500).json({ message: error.message || 'Failed to verify payment' });
        }
    },

    /**
     * POST /api/payments/cod
     * Creates a Cash on Delivery order (no payment verification needed).
     */
    async createCodOrder(req: Request, res: Response): Promise<void> {
        try {
            const userId = (req as any).user?.id;
            const { items, shippingAddress } = req.body;

            if (!items || items.length === 0) {
                res.status(400).json({ message: 'No items provided' });
                return;
            }

            const { resolvedItems, total } = await resolveItems(items);
            for (const item of resolvedItems) {
                await Product.findByIdAndUpdate(item.productId, { $inc: { stock: -item.quantity } });
            }

            const order = await Order.create({
                user: userId,
                items: resolvedItems,
                shippingAddress,
                total,
                status: 'Processing',
                paymentMethod: 'cod',
                paymentStatus: 'Pending',
            });

            // Send notifications (non-blocking)
            sendOrderNotifications({ userId, order, shippingAddress, paymentMethod: 'cod' });

            res.status(201).json({ message: 'COD order placed successfully!', order });
        } catch (error: any) {
            console.error('COD order error:', error);
            res.status(500).json({ message: error.message || 'Failed to place COD order' });
        }
    },
};
