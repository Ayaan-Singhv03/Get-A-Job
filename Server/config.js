import 'dotenv/config';

export function getConfig(env = process.env) {
  for (const key of ['MONGODB_URI', 'FRONTEND_URL']) {
    if (!env[key]) throw new Error(`${key} is required`);
  }
  const origins = env.FRONTEND_URL.split(',').map((value) => {
    const url = new URL(value.trim());
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.pathname !== '/'
    )
      throw new Error('FRONTEND_URL must contain HTTP(S) origins without paths');
    return url.origin;
  });
  const production = env.NODE_ENV === 'production';
  const supabaseUrl = env.SUPABASE_URL?.trim() || '';
  const supabaseKey = env.SUPABASE_PUBLISHABLE_KEY?.trim() || '';
  if (Boolean(supabaseUrl) !== Boolean(supabaseKey))
    throw new Error('Set both SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY');
  if (supabaseUrl) {
    const url = new URL(supabaseUrl);
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      (production && url.protocol !== 'https:') ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.pathname !== '/'
    )
      throw new Error('Invalid SUPABASE_URL');
    let role;
    try {
      role = JSON.parse(Buffer.from(supabaseKey.split('.')[1] || '', 'base64url').toString()).role;
    } catch {
      /* New publishable keys are not JWTs. */
    }
    if (supabaseKey.startsWith('sb_secret_') || role === 'service_role')
      throw new Error('Use a Supabase publishable or legacy anon key, not an elevated server key');
  }
  if (production && !supabaseUrl)
    throw new Error('Supabase authentication credentials are required in production');
  const sameSite = env.COOKIE_SAME_SITE || 'lax';
  if (!['lax', 'strict', 'none'].includes(sameSite)) throw new Error('Invalid COOKIE_SAME_SITE');
  if (sameSite === 'none' && !production)
    throw new Error('Cross-site cookies require production HTTPS');
  if (production) {
    if (origins.some((origin) => !origin.startsWith('https://')))
      throw new Error('Production origins must use HTTPS');
    for (const key of ['CLOUDINARY_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_SECRET_KEY']) {
      if (!env[key]) throw new Error(`${key} is required in production`);
    }
  }
  const port = Number(env.PORT || 8000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT');
  const trustProxy = Number(env.TRUST_PROXY || 0);
  if (!Number.isInteger(trustProxy) || trustProxy < 0) throw new Error('Invalid TRUST_PROXY');
  return {
    mongoUri: env.MONGODB_URI,
    supabaseUrl,
    supabaseKey,
    origins,
    production,
    sameSite,
    port,
    trustProxy,
  };
}

export function cookieOptions(config) {
  return { httpOnly: true, secure: config.production, sameSite: config.sameSite, path: '/' };
}
