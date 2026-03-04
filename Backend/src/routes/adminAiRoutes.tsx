import { Router } from 'express';
import { adminAiController } from '../controllers/adminAiController';
import { authMiddleware, adminMiddleware } from '../middleware/authMiddleware';

const router = Router();

// All AI admin routes are protected
router.post('/auto-fill', authMiddleware, adminMiddleware, adminAiController.autoFillHerbDetails);
router.post('/translate', authMiddleware, adminMiddleware, adminAiController.autoTranslateHerb);
router.post('/pubmed', authMiddleware, adminMiddleware, adminAiController.fetchPubmedArticles);

export default router;
