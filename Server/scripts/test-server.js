import express from 'express';
// Only used by Playwright. No real database or cloud credentials are used.
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import { seedDemo } from '../services/demo.js';
import { startAuthProvider } from '../test/helpers/auth-provider.js';
const mongo = await MongoMemoryServer.create();
await mongoose.connect(mongo.getUri());
const demo = await seedDemo();
const authProvider = await startAuthProvider({ confirmEmail: true });
for (const user of [demo.student, demo.recruiter, demo.other])
  authProvider.addUser({
    email: user.email,
    password: 'Demo-Password-123',
    metadata: { fullname: user.fullname, phoneNumber: user.phoneNumber, role: user.role },
  });
const media = {
  async upload() {
    return { public_id: 'test-resume', secure_url: 'https://example.invalid/test-image' };
  },
  async destroy() {},
  resumeUrl: () => 'https://example.invalid/test-resume',
};
const app = createApp(
  {
    origins: ['http://localhost:4187'],
    supabaseUrl: authProvider.url,
    supabaseKey: authProvider.key,
    production: false,
    sameSite: 'lax',
    trustProxy: 0,
  },
  { media },
);
// The outbox exists only on this isolated browser-test server, never in createApp.
const testApp = express();
testApp.get('/test/auth-outbox', (_req, res) => res.json(authProvider.messages));
testApp.use(app);
const server = testApp.listen(4188, 'localhost');
for (const signal of ['SIGTERM', 'SIGINT'])
  process.once(signal, () =>
    server.close(async () => {
      await mongoose.disconnect();
      await mongo.stop();
      await authProvider.close();
      process.exit(0);
    }),
  );
