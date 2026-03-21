import mongoose, { Schema, Document } from 'mongoose';

export interface IDoctor extends Document {
    name: string;
    specialization: string[];
    qualifications: string[];
    experience: number;
    address: string;
    location: {
        type: "Point";
        coordinates: [number, number]; // [longitude, latitude]
    };
    phone: string;
    email: string;
    website?: string;
    consultationFee: number;
    rating: number;
    reviewsCount: number;
    image?: string;
    availability: string[];
}

const doctorSchema: Schema = new Schema({
    name: { type: String, required: true },
    specialization: { type: [String], required: true },
    qualifications: { type: [String], required: true },
    experience: { type: Number, required: true },
    address: { type: String, required: true },
    location: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number], required: true } // [lng, lat]
    },
    phone: { type: String, required: true },
    email: { type: String, required: true },
    website: { type: String },
    consultationFee: { type: Number, required: true },
    rating: { type: Number, default: 0 },
    reviewsCount: { type: Number, default: 0 },
    image: { type: String },
    availability: { type: [String], default: [] }
}, {
    timestamps: true
});

// Create 2dsphere index for geospatial queries
doctorSchema.index({ location: '2dsphere' });

export default mongoose.model<IDoctor>('Doctor', doctorSchema);
