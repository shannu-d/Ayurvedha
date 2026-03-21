import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Doctor from './models/Doctor';
import { connectDB } from './config/db';

dotenv.config();

const doctors = [
    {
        name: "Dr. Anjali Sharma",
        specialization: ["Panchakarma", "General Ayurveda"],
        qualifications: ["BAMS", "MD (Ayurveda)"],
        experience: 12,
        address: "AyurCare Wellness Center, Jubilee Hills, Hyderabad, Telangana",
        location: {
            type: "Point",
            coordinates: [78.4111, 17.4326]
        },
        phone: "+91 98765 43210",
        email: "dr.anjali@ayurcare.com",
        website: "https://ayurcare-hyderabad.com",
        consultationFee: 500,
        rating: 4.8,
        reviewsCount: 124,
        availability: ["Mon-Fri: 10AM - 6PM", "Sat: 10AM - 2PM"]
    },
    {
        name: "Dr. Rajesh K. Nair",
        specialization: ["Kaya Chikitsa", "Immunity"],
        qualifications: ["BAMS", "MS (Ayurveda)"],
        experience: 20,
        address: "Kerala Ayurveda Clinic, MG Road, Kochi, Kerala",
        location: {
            type: "Point",
            coordinates: [76.2816, 9.9816]
        },
        phone: "+91 94470 12345",
        email: "rajesh.nair@ayurkerala.com",
        website: "https://ayurkerala-kochi.com",
        consultationFee: 700,
        rating: 4.9,
        reviewsCount: 312,
        availability: ["Mon-Sat: 9AM - 8PM"]
    }
];

const seedDoctors = async () => {
    try {
        await connectDB();
        await Doctor.deleteMany({});
        await Doctor.insertMany(doctors);
        console.log('✅ Sample doctors seeded successfully');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error seeding doctors:', error);
        process.exit(1);
    }
};

seedDoctors();
