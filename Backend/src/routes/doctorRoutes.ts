import { Router } from 'express';
import { doctorController } from '../controllers/doctorController';
import { authMiddleware, adminMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Route for finding nearby doctors
router.get('/nearby', authMiddleware, doctorController.getNearbyDoctors);

// Get all doctors
router.get('/', authMiddleware, doctorController.getAllDoctors);

// Admin only: add new doctor
router.post('/', authMiddleware, adminMiddleware, doctorController.addDoctor);

export default router;
