// Local HTTP implementation of the Supabase Auth contract for tests only.
// Production code always calls the configured Supabase project through the official SDK.
import express from 'express';
import { randomUUID, randomBytes, createHmac } from 'node:crypto';
export async function startAuthProvider({ confirmEmail = false } = {}) {
  const app = express();
  app.use(express.json());
  const users = new Map(),
    access = new Map(),
    refresh = new Map(),
    links = new Map();
  const messages = [],
    stats = { refresh: 0, logout: 0, requests: 0 };
  let lifetime = 3600,
    unavailable = false;
  const key = 'sb_publishable_test_only';
  function fail(res, code, status = 400) {
    return res.status(status).json({ code, error_code: code, msg: code, message: code });
  }
  function addUser({
    email,
    password = 'password123',
    metadata = {},
    confirmed = true,
    id = randomUUID(),
  }) {
    const user = {
      id,
      aud: 'authenticated',
      role: 'authenticated',
      email: email.toLowerCase().trim(),
      email_confirmed_at: confirmed ? new Date().toISOString() : null,
      confirmed_at: confirmed ? new Date().toISOString() : null,
      user_metadata: metadata,
      app_metadata: { provider: 'email', providers: ['email'] },
      created_at: new Date().toISOString(),
      identities: [{ id, user_id: id, provider: 'email', identity_data: { email } }],
    };
    users.set(user.email, { user, password });
    return user;
  }
  function session(user) {
    const now = Math.floor(Date.now() / 1000);
    const payload = {
      sub: user.id,
      aud: 'authenticated',
      role: 'authenticated',
      email: user.email,
      iat: now,
      exp: now + lifetime,
      session_id: randomUUID(),
      amr: [{ method: 'password', timestamp: now }],
    };
    const unsigned = [
      Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url'),
      Buffer.from(JSON.stringify(payload)).toString('base64url'),
    ].join('.');
    const token = `${unsigned}.${createHmac('sha256', 'test-only-signing-key').update(unsigned).digest('base64url')}`;
    const refreshToken = randomBytes(32).toString('hex');
    const result = {
      access_token: token,
      token_type: 'bearer',
      expires_in: lifetime,
      expires_at: payload.exp,
      refresh_token: refreshToken,
      user,
    };
    access.set(token, { user, expires: payload.exp });
    refresh.set(refreshToken, result);
    return result;
  }
  function current(req) {
    const entry = access.get(req.get('authorization')?.replace(/^Bearer /i, ''));
    return entry?.expires > Date.now() / 1000 ? entry.user : null;
  }
  function issueLink(email, type, redirectTo) {
    const token = randomBytes(24).toString('hex');
    links.set(token, { email, type });
    const message = { email, type, token_hash: token, redirectTo };
    messages.push(message);
    return message;
  }
  app.use('/auth/v1', (req, res, next) => {
    stats.requests++;
    res.set('X-Supabase-Api-Version', '2024-01-01');
    if (unavailable) return fail(res, 'unexpected_failure', 503);
    if (req.get('apikey') !== key) return fail(res, 'invalid_api_key', 401);
    next();
  });
  app.post('/auth/v1/signup', (req, res) => {
    const { email, password, data } = req.body;
    if (users.has(email))
      return confirmEmail
        ? res.json({ ...users.get(email).user, identities: [] })
        : fail(res, 'user_already_exists', 422);
    const user = addUser({ email, password, metadata: data, confirmed: !confirmEmail });
    if (confirmEmail) {
      issueLink(email, 'email', req.query.redirect_to);
      return res.json(user);
    }
    res.json(session(user));
  });
  app.post('/auth/v1/token', (req, res) => {
    if (req.query.grant_type === 'refresh_token') {
      stats.refresh++;
      const previous = refresh.get(req.body.refresh_token);
      if (!previous) return fail(res, 'refresh_token_not_found');
      if (previous.rotated) return res.json(previous.rotated);
      const next = session(previous.user);
      previous.rotated = next;
      return res.json(next);
    }
    const record = users.get(req.body.email);
    if (!record || record.password !== req.body.password) return fail(res, 'invalid_credentials');
    if (!record.user.email_confirmed_at) return fail(res, 'email_not_confirmed');
    res.json(session(record.user));
  });
  app.get('/auth/v1/user', (req, res) => {
    const user = current(req);
    return user ? res.json(user) : fail(res, 'bad_jwt', 401);
  });
  app.put('/auth/v1/user', (req, res) => {
    const user = current(req);
    if (!user) return fail(res, 'bad_jwt', 401);
    if (req.body.password) users.get(user.email).password = req.body.password;
    res.json(user);
  });
  app.post('/auth/v1/logout', (req, res) => {
    stats.logout++;
    const user = current(req);
    if (!user) return fail(res, 'bad_jwt', 401);
    for (const [token, value] of refresh) if (value.user.id === user.id) refresh.delete(token);
    res.status(204).end();
  });
  app.post('/auth/v1/verify', (req, res) => {
    const link = links.get(req.body.token_hash);
    if (!link || link.type !== req.body.type) return fail(res, 'otp_expired', 403);
    links.delete(req.body.token_hash);
    const record = users.get(link.email);
    record.user.email_confirmed_at = new Date().toISOString();
    record.user.confirmed_at = record.user.email_confirmed_at;
    res.json(session(record.user));
  });
  app.post('/auth/v1/resend', (req, res) => {
    const record = users.get(req.body.email);
    if (record && !record.user.email_confirmed_at)
      issueLink(req.body.email, 'email', req.query.redirect_to);
    res.json({});
  });
  app.post('/auth/v1/recover', (req, res) => {
    if (users.has(req.body.email)) issueLink(req.body.email, 'recovery', req.query.redirect_to);
    res.json({});
  });
  const server = await new Promise((resolve) => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
  });
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    key,
    users,
    access,
    refresh,
    links,
    messages,
    stats,
    addUser,
    issueLink,
    setLifetime(value) {
      lifetime = value;
    },
    setUnavailable(value) {
      unavailable = value;
    },
    async close() {
      await new Promise((resolve) => server.close(resolve));
    },
  };
}
