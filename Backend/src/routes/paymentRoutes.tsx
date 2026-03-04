import { Router } from 'express';
import { paymentController } from '../controllers/paymentController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// All payment routes require authentication
router.post('/create-order', authMiddleware, paymentController.createRazorpayOrder);
router.post('/verify', authMiddleware, paymentController.verifyAndCreateOrder);
router.post('/cod', authMiddleware, paymentController.createCodOrder);

export default router;
