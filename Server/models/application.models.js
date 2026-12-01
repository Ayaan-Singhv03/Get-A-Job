import mongoose from 'mongoose';
import { APPLICATION_STATUSES, DEFAULT_APPLICATION_STATUS } from '../utils/constants.js';
const applicationSchema = new mongoose.Schema(
  {
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
    applicant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: DEFAULT_APPLICATION_STATUS,
      required: true,
    },
  },
  { timestamps: true },
);
applicationSchema.index({ job: 1, applicant: 1 }, { unique: true });
applicationSchema.index({ applicant: 1, createdAt: -1 });
export const Application = mongoose.model('Application', applicationSchema);
