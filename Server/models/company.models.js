import mongoose from 'mongoose';
const companySchema = new mongoose.Schema(
  {
    companyName: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, maxlength: 5000, default: '' },
    website: { type: String, maxlength: 2000, default: '' },
    location: { type: String, maxlength: 200, default: '' },
    logo: { type: String, default: '' },
    logoAssetId: { type: String, select: false },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true },
);
companySchema.index({ companyName: 1 }, { unique: true });
export const Company = mongoose.model('Company', companySchema);
