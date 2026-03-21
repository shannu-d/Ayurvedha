import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IDoshaProfile {
  dosha: 'Vata' | 'Pitta' | 'Kapha' | 'Vata-Pitta' | 'Pitta-Kapha' | 'Vata-Kapha' | 'Tridoshic';
  scores: { Vata: number; Pitta: number; Kapha: number };
  confidence?: number;
  answeredCount?: number;
  questionPath?: string[];
  version?: string;
  completedAt: Date;
}

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  password?: string;
  googleId?: string;
  avatar?: string;
  phone?: string;
  isVerified: boolean;
  role: 'user' | 'admin';
  doshaProfile?: IDoshaProfile;
  doshaQuizHistory?: IDoshaProfile[];
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      minlength: 6,
      select: false,
    },
    googleId: {
      type: String,
      sparse: true,
      unique: true,
    },
    avatar: {
      type: String,
      default: '',
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    phone: {
      type: String,
      trim: true,
      default: null,
    },
    doshaProfile: {
      dosha: { type: String, default: null },
      scores: {
        Vata: { type: Number, default: 0 },
        Pitta: { type: Number, default: 0 },
        Kapha: { type: Number, default: 0 },
      },
      confidence: { type: Number, default: null },
      answeredCount: { type: Number, default: null },
      questionPath: { type: [String], default: [] },
      version: { type: String, default: null },
      completedAt: { type: Date },
    },
    doshaQuizHistory: {
      type: [
        {
          dosha: { type: String, default: null },
          scores: {
            Vata: { type: Number, default: 0 },
            Pitta: { type: Number, default: 0 },
            Kapha: { type: Number, default: 0 },
          },
          confidence: { type: Number, default: null },
          answeredCount: { type: Number, default: null },
          questionPath: { type: [String], default: [] },
          version: { type: String, default: null },
          completedAt: { type: Date },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

export const User = mongoose.model<IUser>('User', userSchema);
