import { Router } from 'express';
import { wellnessController } from '../controllers/wellnessController';

const router = Router();

// Public / Optional Auth (auth check done inside controller for personalization)
router.get('/dosha-recommend', wellnessController.doshaRecommend);

// Public route for herb lookup
router.get('/herb-lookup', wellnessController.herbLookup);

// Public route for calculating wellness score
router.post('/score', wellnessController.wellnessScore);

export default router;
