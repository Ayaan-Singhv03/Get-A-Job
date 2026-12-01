import mongoose from 'mongoose';
import { JOB_TYPES } from '../utils/constants.js';
const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, maxlength: 200 },
    description: { type: String, required: true, maxlength: 10000 },
    requirements: [{ type: String, maxlength: 200 }],
    salary: { type: Number, required: true, min: 0, max: 1000000 },
    experienceLevel: { type: Number, required: true, min: 0, max: 60 },
    location: { type: String, required: true, maxlength: 200 },
    jobType: {
      type: String,
      enum: JOB_TYPES,
      required: true,
    },
    position: { type: Number, required: true, min: 1, max: 10000, validate: Number.isInteger },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);
jobSchema.index({ createdAt: -1, _id: -1 });
jobSchema.index({ created_by: 1, createdAt: -1 });
jobSchema.index({ title: 'text', description: 'text' });
export const Job = mongoose.model('Job', jobSchema);
