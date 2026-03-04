import { Router } from 'express';
import { symptomController } from '../controllers/symptomController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Public / Optional Auth (auth check done inside controller)
router.post('/analyze', symptomController.analyze);

// Protected — history
router.get('/history', authMiddleware, symptomController.getHistory);
router.delete('/history', authMiddleware, symptomController.clearHistory);

export default router;
