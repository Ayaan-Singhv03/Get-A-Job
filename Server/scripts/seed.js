import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../utils/db.js';
import { seedDemo } from '../services/demo.js';
if (process.env.NODE_ENV === 'production' || !process.argv.includes('--confirm-demo'))
  throw new Error('Use --confirm-demo with a non-production, empty demo database');
if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required');
try {
  await connectDB(process.env.MONGODB_URI);
  await seedDemo();
  console.log(
    'Created synthetic demo profiles and a job. Authentication must be configured separately in Supabase; no local passwords were created.',
  );
} finally {
  await mongoose.disconnect();
}
