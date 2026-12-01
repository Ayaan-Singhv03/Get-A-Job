# Supabase Auth: complete setup

The application now uses **Supabase Auth for email/password authentication**, while MongoDB keeps profiles, companies, jobs, and applications. Cloudinary still stores media. You do not need Supabase database tables, SQL, triggers, an RLS policy, a JWT signing secret, or a service-role key for this integration.

The React frontend talks to Express. Express creates a fresh official Supabase server client per request, verifies the user with `auth.getUser()`, and stores the session in HTTP-only cookies. Access/refresh tokens are never returned in application JSON or stored by React in local storage. Supabase's SDK refreshes expiring sessions and handles cookie rotation/chunking.

## 1. Create your Supabase project

Create a project in [Supabase](https://supabase.com/dashboard). Wait for it to become available. In the project's API settings/Connect dialog, copy:

- Project URL, such as `https://YOUR_PROJECT_REF.supabase.co`.
- **Publishable key** (`sb_publishable_...`). A legacy `anon` key also works.

Do **not** use a secret key (`sb_secret_...`) or a legacy `service_role` key. The server rejects elevated keys because this flow does not need administrator access.

## 2. Fill only the server-side credentials

The local `Server/.env` has empty placeholders ready for you. Set:

```dotenv
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_PUBLISHABLE_KEY=YOUR_PROJECT_PUBLISHABLE_KEY
```

These are the only new credentials needed. Do not place them in a `VITE_*` variable. Keep existing MongoDB and Cloudinary settings; Supabase Auth does not replace those services. The unused legacy `SECRET_KEY` is no longer required.

For a fresh clone, copy `Server/.env.example` to `Server/.env` and `Client/.env.example` to `Client/.env`, then fill the existing database configuration as described in the root README. Use Node 22.12+ or Node 24.

Without Supabase credentials, local public job browsing remains available. Login/signup display an unavailable notice and disable submission. Production startup requires valid credential settings. There is no fallback to the previous local-password implementation or a test authentication mode.

## 3. Configure email signup

In Supabase **Authentication → Sign In / Providers → Email** (the dashboard may label this section Providers):

- Enable the Email provider and new user signups.
- Enable **Confirm email** (recommended; the code supports both confirmation settings).
- Set minimum password length to **8 or greater**, matching your desired policy. The app enforces at least 8 characters and at most 72 UTF-8 bytes.
- Keep secure email change enabled. Email is managed by Supabase, and is read-only in the app's profile editor.
- Keep refresh token rotation enabled. The app relies on SDK-managed refresh, not a separately signed application JWT.

Users sign up through the app so their full name, phone, and initial student/recruiter role are supplied. Accounts created manually without these values cannot provision a new profile; use the app or supply `fullname`, `phoneNumber`, and `role` (`student` or `recruiter`) in the user's Supabase metadata. Metadata is read only when provisioning a new profile. Subsequent metadata edits cannot change an existing profile's role.

## 4. Set Site URL and redirect allowlist

In **Authentication → URL Configuration**, set the local Site URL:

```text
http://localhost:5173
```

Add these exact local Redirect URLs:

```text
http://localhost:5173/auth/confirm
http://localhost:5173/auth/reset-password
```

For deployment, set Site URL to your actual HTTPS frontend URL and add its exact callback URLs too:

```text
https://YOUR_FRONTEND_DOMAIN/auth/confirm
https://YOUR_FRONTEND_DOMAIN/auth/reset-password
```

The API derives each email redirect from the request's trusted frontend Origin; it does not accept arbitrary redirect URLs or trust the Host header. Put each permitted frontend origin in `FRONTEND_URL`. Do not include callback paths in `FRONTEND_URL` itself.

If your frontend uses another local port, update its two allowlisted URLs and `FRONTEND_URL` to match. Do not mix `localhost` and `127.0.0.1` for the frontend/API hostname.

## 5. Install the supplied email templates

This step is required for the callback flow. In **Authentication → Email Templates**:

1. Open **Confirm signup**. Set a suitable subject and paste [confirmation.html](../supabase/templates/confirmation.html).
2. Open **Reset password**. Paste [recovery.html](../supabase/templates/recovery.html).
3. Save both templates.

Their action links use `{{ .RedirectTo }}` and `{{ .TokenHash }}`:

```html
<!-- Confirm signup -->
<a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&amp;type=email">Confirm email</a>

<!-- Reset password -->
<a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&amp;type=recovery">Reset password</a>
```

Do not substitute `{{ .ConfirmationURL }}` into these buttons: this app uses `verifyOtp` on its API with a one-time token hash rather than expecting browser-readable session tokens or an OAuth callback. `emailRedirectTo` is supplied for both initial signup and confirmation resend; password recovery supplies `redirectTo`.

The frontend removes token hashes from the address bar/history after loading. Verification requires a button click, so React Strict Mode, previews, and ordinary link prefetching do not redeem a one-time link automatically. Links work when opened in another browser/device; the receiving browser becomes signed in after verification. Configure the same frontend allowlist for every environment.

## 6. Configure email delivery

For your own initial testing, check the project's built-in email delivery restrictions. Supabase's built-in sender is rate limited and generally restricted to the organization's authorized email addresses. To deliver to arbitrary job seekers/recruiters, configure **custom SMTP** in Supabase Authentication settings with your email provider and a verified sender/domain.

Keep SMTP credentials in Supabase, not the app. If your mail provider rewrites/tracks links, disable link tracking for auth emails so one-time token URLs are not altered. Confirm that both templates deliver and links reach the correct frontend route. No SMTP secrets are needed in this repository.

## 7. Check the configuration and start

From the repository root:

```sh
npm --prefix Server ci
npm --prefix Client ci
cd Server
npm run auth:check
npm run dev
```

In another terminal:

```sh
npm --prefix Client run dev
```

`auth:check` tests the project URL/key with Supabase's settings endpoint and reports email/signup/confirmation availability. It does not print credentials, create accounts, or send messages. It cannot verify your SMTP inbox or dashboard template contents; check those in the browser using the following steps.

The current local setup uses frontend `http://localhost:5173` and API `http://localhost:8001` because port 8000 was occupied. Keep `Client/.env`'s `VITE_BACKEND_URL` matched to `Server/.env`'s `PORT`. Restart the backend after changing server credentials and the frontend after changing frontend build-time settings.

## 8. Verify the full user journey

1. Open `/signup`. Enter a real email address you control, name, phone, password, and account type.
2. With confirmations enabled, see **Check your inbox**. An unconfirmed signup cannot access application APIs or create a Mongo profile.
3. Open the confirmation email and click **Confirm email** on the page. You should be signed in and land on the student or recruiter workspace.
4. Refresh the page. Your session and profile should remain available. Inspect browser cookies: the `gaj-auth` cookie (possibly chunked) is HTTP-only. No auth tokens should appear in local storage or JSON responses.
5. Log out and log in with the same email/password. Try a wrong password and check that the UI handles the error.
6. Use **Resend confirmation** for an unconfirmed account. Responses intentionally avoid revealing whether an email exists.
7. Use **Forgot password?**. Open the reset email, click **Verify reset link**, enter matching new passwords, and submit. Log out and log in with the new password.
8. Try an already-used or expired email link. The app should offer a way to request a fresh link.
9. Upload a profile photo from **Edit profile**, then edit details/upload a PDF resume. Photos are uploaded after signup/confirmation to avoid orphaned unauthenticated uploads.
10. Test a student application and the owning recruiter's applicant/status flow.

With Confirm email disabled in Supabase, signup signs in immediately instead of showing the inbox screen. This is supported but does not test email delivery.

## Existing accounts and data

Existing MongoDB IDs, company ownership, jobs, and applications are retained. Old application JWT cookies are rejected. Existing passwords are **not** migrated to Supabase and cannot be used to log in through the old API.

An existing user should sign up in Supabase using the **same email** and confirm it. Only a verified Supabase email can link an existing, unlinked Mongo profile. The profile keeps its original Mongo ID and role; its obsolete password hash is removed on linking. An email that is already linked to another Supabase UUID is not silently reassigned. Do not delete/recreate Supabase identities without a deliberate administrator reconciliation of `supabaseId`.

User profiles have a unique sparse `supabaseId` index, created at startup and by the migration command. No Supabase SQL migration is needed. Normalized legacy email collisions must be resolved using the existing database migration workflow first.

The demo seed now creates synthetic Mongo profiles/jobs **without local passwords**. `example.test` addresses cannot receive real mail; they are only for automated tests or a separate local Supabase environment. Create real demo users through the app with reachable addresses for a hosted project.

## Production settings

- Use HTTPS, `NODE_ENV=production`, exact `FRONTEND_URL` values, and the correct `VITE_BACKEND_URL` when building React.
- On the same site, keep `COOKIE_SAME_SITE=lax`. For a genuinely cross-site API, set `COOKIE_SAME_SITE=none`; production cookies are always Secure. Browser third-party-cookie restrictions may require a shared-site/same-origin proxy.
- Keep API/session responses uncached. The app sets `Cache-Control: private, no-store` when Supabase writes session cookies. Do not cache `Set-Cookie` responses at your CDN.
- Configure shared rate limiting for multi-instance production. The API rate-limits login, signup, confirmation, resend, and recovery endpoints; Supabase also applies provider limits.
- Change passwords through Supabase only. The app's profile endpoint rejects independent email changes to Mongo. Verified email changes made through Supabase synchronize on the next authenticated API request, provided there is no conflicting existing profile.
- Logout requests revocation of the current Supabase session's refresh token and always clears the browser cookies. If the provider is unavailable, the API reports `revocationPending: true`; the browser is signed out, but provider revocation has not been confirmed. As with Supabase generally, an already-issued access JWT has its own expiry; do not treat logout as cryptographic invalidation of every access token or every device.

## Optional local Supabase stack

[supabase/config.toml](../supabase/config.toml) supplies signup, confirmation, refresh rotation, redirect URLs, and both email templates for a local Supabase CLI stack. It requires a separately installed Supabase CLI and Docker:

```sh
supabase start
supabase status
```

Use its printed local API URL and anon/publishable key in `Server/.env`; open the local mail viewer at `http://localhost:54324`. MongoDB is still required. The optional Docker stack was not launched as part of this implementation; automated tests use the real Supabase SDK against an isolated local HTTP Auth-contract fixture instead.

## Automated checks

```sh
npm --prefix Server run lint
npm --prefix Server test
npm --prefix Client run lint
npm --prefix Client run build
cd Client
PLAYWRIGHT_CHANNEL=chrome npm run test:e2e
```

Tests require no Supabase credentials or real email. The HTTP fixture lives only under `Server/test/helpers`; only the isolated Playwright test server exposes its test outbox. The application server has no outbox/test bypass. Tests cover verification/replay, recovery, session refresh/cookies, provider outages, profile linking/role immutability, and all existing application authorization paths. A real-project/email smoke test remains necessary after you supply credentials and configure Supabase.

## Troubleshooting

| Symptom                                       | Check                                                                                                               |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Sign-in is being set up                       | Fill both server credential values and restart the backend                                                          |
| Credential configuration rejected             | Use the project URL plus publishable/anon key, not service-role/secret key                                          |
| Confirmation email never arrives              | Supabase Auth logs, SMTP configuration, built-in sender restrictions, spam, provider rate limits                    |
| Email opens the wrong page or has no token    | Exact Redirect URL allowlist and the supplied email templates                                                       |
| Invalid/expired confirmation                  | Request a new link; each link is single-use and may have expired                                                    |
| Session disappears on refresh                 | Matching local hostnames, `withCredentials`, allowed frontend origin, HTTPS/SameSite, proxy/CDN caching             |
| Login works but account profile is incomplete | Create the user through the app or supply valid signup metadata; do not change an established role through metadata |
| Existing profile conflict                     | Check normalized email and `supabaseId`; do not overwrite ownership or link a different identity automatically      |

Official references: [server-side sessions](https://supabase.com/docs/guides/auth/server-side/advanced-guide), [signup](https://supabase.com/docs/reference/javascript/auth-signup), [verifyOtp](https://supabase.com/docs/reference/javascript/auth-verifyotp), [password recovery](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail), [email templates](https://supabase.com/docs/guides/auth/auth-email-templates), [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp).
