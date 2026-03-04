import mongoose, { Document, Schema } from 'mongoose';

export interface ISymptomHistory extends Document {
    user: mongoose.Types.ObjectId;
    query: string;
    detectedSymptoms: string[];
    dosha: string;
    topHerbs: string[];          // top-3 herb names
    doshaCount: { Vata: number; Pitta: number; Kapha: number };
    createdAt: Date;
}

const symptomHistorySchema = new Schema<ISymptomHistory>(
    {
        user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        query: { type: String, required: true, trim: true },
        detectedSymptoms: { type: [String], default: [] },
        dosha: { type: String, default: 'Unknown' },
        topHerbs: { type: [String], default: [] },
        doshaCount: {
            type: { Vata: Number, Pitta: Number, Kapha: Number },
            default: { Vata: 0, Pitta: 0, Kapha: 0 },
        },
    },
    { timestamps: true }
);

// Keep only the last 20 analyses per user
symptomHistorySchema.index({ user: 1, createdAt: -1 });

export const SymptomHistory = mongoose.model<ISymptomHistory>('SymptomHistory', symptomHistorySchema);
