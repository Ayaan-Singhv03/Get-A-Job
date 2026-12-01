import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../utils/db.js';
import { migrate } from '../services/migration.js';
if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required');
try {
  await connectDB(process.env.MONGODB_URI);
  const result = await migrate(mongoose.connection.db, { apply: process.argv.includes('--apply') });
  console.log(
    JSON.stringify(
      {
        mode: process.argv.includes('--apply') ? 'apply' : 'dry-run',
        summary: result.summary,
        blockers: result.blockers,
      },
      null,
      2,
    ),
  );
  if (result.blockers.length) process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
