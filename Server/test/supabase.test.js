import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app.js';
import { User } from '../models/user.model.js';
import { startAuthProvider } from './helpers/auth-provider.js';
const origin = 'http://localhost:5173';
let provider, mongo;
const config = { origins: [origin], production: false, sameSite: 'lax', trustProxy: 0 };
const signup = {
  fullname: 'Supabase Student',
  email: 'confirmed@example.com',
  phoneNumber: '+91 0123456789',
  password: 'Password-123',
  role: 'student',
};
const post = (agent, path) => agent.post(`/api/v1/user/${path}`).set('Origin', origin);
function app() {
  return createApp({ ...config, supabaseUrl: provider.url, supabaseKey: provider.key });
}
before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await User.init();
  provider = await startAuthProvider({ confirmEmail: true });
});
after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
  await provider?.close();
});
test('unconfigured auth leaves public browsing available and disables authentication explicitly', async () => {
  const site = createApp(config);
  assert.equal((await request(site).get('/api/v1/user/auth-config')).body.configured, false);
  assert.equal((await request(site).get('/api/v1/user/session')).status, 401);
  assert.equal(
    (await post(request(site), 'login').send({ email: signup.email, password: signup.password }))
      .status,
    503,
  );
});
test('signup waits for confirmation; verification creates a safe role-bound profile and HTTP-only cookies', async () => {
  const agent = request.agent(app());
  const created = await post(agent, 'register').send(signup);
  assert.equal(created.status, 201);
  assert.equal(created.body.verificationRequired, true);
  assert.ok(!created.body.user);
  assert.equal(await User.countDocuments({ email: signup.email }), 0);
  assert.equal((await post(agent, 'login').send(signup)).status, 403);
  const link = provider.messages.at(-1);
  assert.equal(link.redirectTo, origin + '/auth/confirm');
  const verified = await post(agent, 'verify').send({ token_hash: link.token_hash, type: 'email' });
  assert.equal(verified.status, 200, JSON.stringify(verified.body));
  assert.equal(verified.body.user.role, 'student');
  assert.ok(!('access_token' in verified.body));
  assert.ok(!('supabaseId' in verified.body.user));
  assert.ok(!('password' in verified.body.user));
  assert.ok(
    verified.headers['set-cookie'].some(
      (cookie) =>
        cookie.startsWith('gaj-auth') &&
        cookie.includes('HttpOnly') &&
        cookie.includes('SameSite=Lax'),
    ),
  );
  assert.equal((await agent.get('/api/v1/user/session')).status, 200);
  assert.equal(
    (await post(agent, 'verify').send({ token_hash: link.token_hash, type: 'email' })).status,
    400,
  );
  const stored = await User.findOne({ email: signup.email }).select('+password +supabaseId');
  assert.ok(stored.supabaseId);
  assert.equal(stored.password, undefined);
});
test('existing accounts are hidden by signup and generic reset/resend responses', async () => {
  const agent = request.agent(app());
  const duplicated = await post(agent, 'register').send(signup);
  assert.equal(duplicated.status, 201);
  assert.equal(duplicated.body.verificationRequired, true);
  for (const route of ['forgot-password', 'resend']) {
    const known = await post(agent, route).send({ email: signup.email });
    const unknown = await post(agent, route).send({ email: 'unknown@example.com' });
    assert.equal(known.status, 200);
    assert.equal(known.body.message, unknown.body.message);
  }
});
test('password recovery verifies a one-time link and changes the provider password', async () => {
  const agent = request.agent(app());
  await post(agent, 'forgot-password').send({ email: signup.email });
  const link = provider.messages.at(-1);
  assert.equal(link.redirectTo, origin + '/auth/reset-password');
  assert.equal(
    (await post(agent, 'reset-password').send({ password: 'Replacement-123' })).status,
    401,
  );
  assert.equal(
    (await post(agent, 'verify').send({ token_hash: link.token_hash, type: 'email' })).status,
    400,
  );
  assert.equal(
    (await post(agent, 'verify').send({ token_hash: link.token_hash, type: 'recovery' })).status,
    200,
  );
  assert.equal((await post(agent, 'reset-password').send({ password: 'short' })).status, 400);
  assert.equal(
    (await post(agent, 'reset-password').send({ password: 'Replacement-123' })).status,
    200,
  );
  assert.equal(
    (await post(request(app()), 'login').send({ email: signup.email, password: signup.password }))
      .status,
    401,
  );
  assert.equal(
    (await post(request(app()), 'login').send({ email: signup.email, password: 'Replacement-123' }))
      .status,
    200,
  );
});
test('expired access sessions refresh through the SDK and rotate HTTP-only cookies', async () => {
  provider.setLifetime(1);
  const agent = request.agent(app());
  assert.equal(
    (await post(agent, 'login').send({ email: signup.email, password: 'Replacement-123' })).status,
    200,
  );
  provider.setLifetime(3600);
  const before = provider.stats.refresh;
  const result = await agent.get('/api/v1/user/session');
  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.ok(provider.stats.refresh > before);
  assert.ok(
    result.headers['set-cookie'].some(
      (cookie) => cookie.startsWith('gaj-auth') && cookie.includes('HttpOnly'),
    ),
  );
});
test('verified legacy accounts link once, preserve Mongo IDs/roles, and remove local password hashes', async () => {
  const legacy = await User.create({
    fullname: 'Legacy Recruiter',
    email: 'legacy@example.com',
    phoneNumber: '0012345678',
    role: 'recruiter',
    password: 'legacy-hash',
  });
  const identity = provider.addUser({
    email: legacy.email,
    password: 'Legacy-Password',
    metadata: { ...signup, role: 'student' },
  });
  const agent = request.agent(app());
  const res = await post(agent, 'login').send({ email: legacy.email, password: 'Legacy-Password' });
  assert.equal(res.status, 200);
  assert.equal(res.body.user._id, legacy.id);
  assert.equal(res.body.user.role, 'recruiter');
  identity.user_metadata.role = 'student';
  assert.equal((await agent.get('/api/v1/user/session')).body.user.role, 'recruiter');
  const linked = await User.findById(legacy.id).select('+supabaseId +password');
  assert.equal(linked.supabaseId, identity.id);
  assert.equal(linked.password, undefined);
});
test('an unverified identity cannot claim a legacy profile', async () => {
  const existing = await User.create({
    fullname: 'Unverified Owner',
    email: 'unverified@example.com',
    phoneNumber: '0012345678',
    role: 'recruiter',
  });
  const identity = provider.addUser({ email: existing.email, confirmed: false, metadata: signup });
  const { resolveIdentity } = await import('../services/identity.js');
  await assert.rejects(
    () => resolveIdentity(identity),
    (error) => error.status === 401,
  );
  assert.equal((await User.findById(existing.id).select('+supabaseId')).supabaseId, undefined);
});
test('changing editable Supabase metadata never changes an established local role', async () => {
  const record = provider.users.get(signup.email);
  record.user.user_metadata.role = 'recruiter';
  const agent = request.agent(app());
  const res = await post(agent, 'login').send({ email: signup.email, password: 'Replacement-123' });
  assert.equal(res.body.user.role, 'student');
  assert.equal(
    (await post(agent, 'verify').send({ token_hash: { $ne: '' }, type: 'email' })).status,
    400,
  );
});
test('provider outages return 503 without silently treating the user as signed out', async () => {
  const agent = request.agent(app());
  await post(agent, 'login').send({ email: signup.email, password: 'Replacement-123' });
  provider.setUnavailable(true);
  const res = await agent.get('/api/v1/user/session');
  provider.setUnavailable(false);
  assert.equal(res.status, 503);
  assert.equal(res.headers['set-cookie'], undefined);
  assert.equal((await agent.get('/api/v1/user/session')).status, 200);
});
test('logout revokes the provider refresh token and clears the local cookie', async () => {
  const agent = request.agent(app());
  await post(agent, 'login').send({ email: signup.email, password: 'Replacement-123' });
  const count = provider.stats.logout;
  const result = await post(agent, 'logout');
  assert.equal(result.status, 200);
  assert.equal(provider.stats.logout, count + 1);
  assert.equal((await agent.get('/api/v1/user/session')).status, 401);
});
test('provider outages do not prevent local logout', async () => {
  const agent = request.agent(app());
  await post(agent, 'login').send({ email: signup.email, password: 'Replacement-123' });
  provider.setUnavailable(true);
  const result = await post(agent, 'logout');
  provider.setUnavailable(false);
  assert.equal(result.status, 200);
  assert.equal(result.body.revocationPending, true);
  assert.equal((await agent.get('/api/v1/user/session')).status, 401);
});
