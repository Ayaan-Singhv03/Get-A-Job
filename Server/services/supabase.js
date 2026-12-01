import { createServerClient } from '@supabase/ssr';
import { cookieOptions } from '../config.js';
import { HttpError } from '../utils/http.js';
export const AUTH_COOKIE = 'gaj-auth';
export function hasAuthCookies(req) {
  return Object.keys(req.cookies || {}).some(
    (name) => name === AUTH_COOKIE || /^gaj-auth\.\d+$/.test(name),
  );
}
export function clearAuthCookies(req, res) {
  for (const name of Object.keys(req.cookies || {})) {
    if (
      name === AUTH_COOKIE ||
      name.startsWith(`${AUTH_COOKIE}.`) ||
      name === `${AUTH_COOKIE}-code-verifier` ||
      name === 'token'
    )
      res.clearCookie(name, cookieOptions(req.app.locals.config));
  }
}
// Never share a user-scoped Supabase client across requests.
export function requestSupabase(req, res) {
  if (req.supabase) return req.supabase;
  const config = req.app.locals.config;
  if (!config.supabaseUrl || !config.supabaseKey)
    throw new HttpError(503, 'Sign-in is being set up. Please try again later.');
  req.supabase = createServerClient(config.supabaseUrl, config.supabaseKey, {
    cookieOptions: { ...cookieOptions(config), name: AUTH_COOKIE, maxAge: 60 * 60 * 24 * 30 },
    global: {
      fetch: (input, init = {}) =>
        fetch(input, {
          ...init,
          signal: init.signal
            ? AbortSignal.any([init.signal, AbortSignal.timeout(10000)])
            : AbortSignal.timeout(10000),
        }),
    },
    cookies: {
      getAll: () => Object.entries(req.cookies || {}).map(([name, value]) => ({ name, value })),
      setAll: (cookies, headers) => {
        for (const [name, value] of Object.entries(headers || {})) res.setHeader(name, value);
        res.set('Cache-Control', 'private, no-store');
        for (const { name, value, options } of cookies) {
          res.cookie(name, value, {
            ...options,
            ...cookieOptions(config),
            ...(options.maxAge !== undefined ? { maxAge: options.maxAge * 1000 } : {}),
          });
          req.cookies[name] = value;
        }
      },
    },
  });
  return req.supabase;
}
export function authError(error, fallback = 'Unable to complete authentication') {
  if (!error) return;
  if (
    error.status === 429 ||
    error.code === 'over_request_rate_limit' ||
    error.code === 'over_email_send_rate_limit'
  )
    throw new HttpError(429, 'Too many attempts. Please wait before trying again.');
  if (!error.status || error.status >= 500 || error.name === 'AuthRetryableFetchError')
    throw new HttpError(503, 'Authentication is temporarily unavailable. Please try again.');
  if (error.code === 'email_not_confirmed')
    throw new HttpError(
      403,
      'Confirm your email before signing in. You can request another confirmation below.',
    );
  if (error.code === 'invalid_credentials') throw new HttpError(401, 'Incorrect email or password');
  if (error.code === 'weak_password')
    throw new HttpError(400, 'Choose a stronger password with at least 8 characters.');
  if (error.code === 'user_already_exists' || error.code === 'email_exists')
    throw new HttpError(
      409,
      'An account with these details already exists. Try signing in or resetting your password.',
    );
  throw new HttpError(400, fallback);
}
export function callbackUrl(req, path) {
  // The origin has already been checked against the allowlist by the app middleware.
  const origin = req.get('origin');
  if (!req.app.locals.config.origins.includes(origin))
    throw new HttpError(403, 'Request origin is not allowed');
  return `${origin}${path}`;
}
