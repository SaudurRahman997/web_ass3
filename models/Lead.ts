import mongoose, { Document, Schema } from 'mongoose';
import { calculateLeadScore } from '@/lib/scoring';

export interface ILeadDocument extends Document {
  name: string;
  email: string;
  propertyInterest: string;
  budget: number;
  status: 'new' | 'contacted' | 'qualified' | 'proposal' | 'closed' | 'lost';
  notes: string;
  assignedTo: mongoose.Types.ObjectId | null;
  score: number;
  scoreLevel: 'high' | 'medium' | 'low';
  createdAt: Date;
  updatedAt: Date;
}

const LeadSchema = new Schema<ILeadDocument>(
  {
    name: {
      type: String,
      required: [true, 'Lead name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    propertyInterest: {
      type: String,
      required: [true, 'Property interest is required'],
      trim: true,
    },
    budget: {
      type: Number,
      required: [true, 'Budget is required'],
      min: [0, 'Budget cannot be negative'],
    },
    status: {
      type: String,
      enum: ['new', 'contacted', 'qualified', 'proposal', 'closed', 'lost'],
      default: 'new',
    },
    notes: {
      type: String,
      default: '',
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    score: {
      type: Number,
      default: 0,
    },
    scoreLevel: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'low',
    },
  },
  { timestamps: true }
);

// Middleware: auto-calculate score on create and budget update
LeadSchema.pre('save', function (next) {
  if (this.isNew || this.isModified('budget')) {
    const result = calculateLeadScore(this.budget);
    this.score = result.score;
    this.scoreLevel = result.level;
  }
  next();
});

// Also handle findOneAndUpdate
LeadSchema.pre('findOneAndUpdate', function (next) {
  const update = this.getUpdate() as any;
  if (update?.budget !== undefined) {
    const result = calculateLeadScore(update.budget);
    update.score = result.score;
    update.scoreLevel = result.level;
  }
  next();
});

export default mongoose.models.Lead || mongoose.model<ILeadDocument>('Lead', LeadSchema);
