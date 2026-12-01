import { getConfig } from '../config.js';
const config = getConfig();
if (!config.supabaseUrl || !config.supabaseKey) {
  console.error(
    'Fill SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in Server/.env. See docs/SUPABASE_SETUP.md.',
  );
  process.exitCode = 1;
} else {
  try {
    const response = await fetch(`${config.supabaseUrl.replace(/\/$/, '')}/auth/v1/settings`, {
      headers: { apikey: config.supabaseKey },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok)
      throw new Error(
        `Supabase rejected the settings request (HTTP ${response.status}). Check the project URL and publishable/anon key.`,
      );
    const settings = await response.json();
    console.log('Supabase connection: OK');
    console.log(
      'Email provider:',
      settings.external?.email ? 'enabled' : 'DISABLED — enable it in Supabase Auth',
    );
    console.log('Signup:', settings.disable_signup ? 'DISABLED' : 'enabled');
    console.log(
      'Email confirmation:',
      settings.mailer_autoconfirm
        ? 'disabled — signup signs in immediately'
        : 'enabled — verification is required',
    );
    console.log('Allowed frontend origins:', config.origins.join(', '));
    console.log(
      'Confirm the Site URL, Redirect URLs, email templates, and SMTP settings using docs/SUPABASE_SETUP.md. This command does not send emails or create users.',
    );
    if (!settings.external?.email || settings.disable_signup) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
