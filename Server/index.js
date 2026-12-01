import { getConfig } from './config.js';
import connectDB from './utils/db.js';
import { createApp } from './app.js';
import mongoose from 'mongoose';
import { User } from './models/user.model.js';
import { Company } from './models/company.models.js';
import { Job } from './models/job.models.js';
import { Application } from './models/application.models.js';
const config = getConfig();
await connectDB(config.mongoUri);
// Do not accept traffic before the uniqueness and search indexes are available.
await Promise.all([User, Company, Job, Application].map((model) => model.createIndexes()));
const app = createApp(config);
if (!process.env.VERCEL) {
  const server = app.listen(config.port, () => console.log(`Server listening on ${config.port}`));
  for (const signal of ['SIGTERM', 'SIGINT'])
    process.once(signal, () => {
      server.close(async () => {
        await mongoose.disconnect();
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 10000).unref();
    });
}
export default app;
