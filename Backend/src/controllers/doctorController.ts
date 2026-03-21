import { Request, Response } from 'express';
import Doctor from '../models/Doctor';

export const doctorController = {
    /**
     * GET /api/doctors/nearby
     * Find doctors within a radius based on query params
     */
    async getNearbyDoctors(req: Request, res: Response): Promise<void> {
        try {
            const { lat, lng, radius = 50, specialization } = req.query;

            if (!lat || !lng) {
                res.status(400).json({ message: 'Latitude and Longitude are required' });
                return;
            }

            const radiusInMeters = Number(radius) * 1000;
            const filter: any = {
                location: {
                    $near: {
                        $geometry: {
                            type: "Point",
                            coordinates: [Number(lng), Number(lat)]
                        },
                        $maxDistance: radiusInMeters
                    }
                }
            };

            if (specialization) {
                filter.specialization = { $in: (specialization as string).split(',') };
            }

            const doctors = await Doctor.find(filter);
            res.status(200).json({ doctors });
        } catch (error: any) {
            console.error('Error fetching nearby doctors:', error);
            res.status(500).json({ message: 'Internal server error' });
        }
    },

    /**
     * GET /api/doctors
     * Get all doctors (for admin or general listing)
     */
    async getAllDoctors(req: Request, res: Response): Promise<void> {
        try {
            const doctors = await Doctor.find().sort({ rating: -1 });
            res.status(200).json({ doctors });
        } catch (error) {
            res.status(500).json({ message: 'Internal server error' });
        }
    },

    /**
     * POST /api/doctors
     * Add a new doctor (Admin only)
     */
    async addDoctor(req: Request, res: Response): Promise<void> {
        try {
            const doctor = new Doctor(req.body);
            await doctor.save();
            res.status(201).json({ message: 'Doctor added successfully', doctor });
        } catch (error: any) {
            res.status(400).json({ message: error.message || 'Failed to add doctor' });
        }
    }
};
