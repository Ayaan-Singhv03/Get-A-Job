import mongoose from 'mongoose';
import { ROLES } from '../utils/constants.js';
const asset = { type: String, select: false };
const userSchema = new mongoose.Schema(
  {
    fullname: { type: String, required: true, trim: true, maxlength: 200 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    phoneNumber: { type: String, required: true, maxlength: 25 },
    // Kept only to read/remove legacy hashes during verified account linking.
    password: { type: String, select: false },
    supabaseId: { type: String, unique: true, sparse: true, select: false },
    role: { type: String, enum: ROLES, required: true },
    profile: {
      bio: { type: String, default: '', maxlength: 2000 },
      skills: [{ type: String, maxlength: 200 }],
      resumeOriginalName: String,
      resumeAssetId: asset,
      profilePhoto: { type: String, default: '' },
      photoAssetId: asset,
    },
  },
  { timestamps: true },
);
export const User = mongoose.model('User', userSchema);
export function publicUser(user) {
  return {
    _id: user._id,
    fullname: user.fullname,
    email: user.email,
    phoneNumber: user.phoneNumber,
    role: user.role,
    profile: {
      bio: user.profile?.bio || '',
      skills: user.profile?.skills || [],
      profilePhoto: user.profile?.profilePhoto || '',
      resumeOriginalName: user.profile?.resumeOriginalName || '',
    },
  };
}
