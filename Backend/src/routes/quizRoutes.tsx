import { Router } from 'express';
import { doshaQuizController } from '../controllers/doshaQuizController';

const router = Router();

router.post('/dosha/analyze', doshaQuizController.analyze);

export default router;
