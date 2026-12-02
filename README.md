# Job Portal

A MERN portfolio project for students to find and apply to jobs and recruiters to manage companies, post jobs, and review applications.

The frontend uses React, Vite, Tailwind, React Router, and Redux Toolkit Query. The API uses Express, MongoDB/Mongoose, Supabase Auth with HTTP-only session cookies, and Cloudinary. JavaScript is used throughout. Job editing/deletion and saved jobs are outside this version's scope. Supabase handles email confirmation and password recovery.

## Requirements and setup

- Node **22.12 or newer in the 22/24 release lines** (`.nvmrc` selects 22).
- MongoDB 7+ locally or a dedicated Atlas database.
- A Cloudinary account for actual image and resume uploads. Text-only local flows work without it.

From the repository root:

```sh
nvm use
npm --prefix Server ci
npm --prefix Client ci
cp Server/.env.example Server/.env
cp Client/.env.example Client/.env
```

Edit `Server/.env`. Set `MONGODB_URI`, `SUPABASE_URL`, and `SUPABASE_PUBLISHABLE_KEY`. Follow the complete [Supabase setup guide](docs/SUPABASE_SETUP.md) for email settings, redirect URLs, and the supplied confirmation/recovery templates. Set all three Cloudinary variables if you want uploads. Never commit `.env` files.

Initialize database indexes, or preview the migration of an existing database:

```sh
cd Server
npm run migrate
# Review the report. For existing data, follow the migration procedure below first.
npm run migrate -- --apply
npm run dev
```

In another terminal, from the repository root:

```sh
npm --prefix Client run dev
```

Open **http://localhost:5173**. The backend defaults to **http://localhost:8000**. Use `localhost` for both, rather than mixing it with `127.0.0.1`, so local cookies stay on the same site. Commands and directory names are case sensitive.

## Environment variables

| Variable                                                         | Purpose                                                                                            |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `MONGODB_URI`                                                    | Dedicated MongoDB connection string; required                                                      |
| `SUPABASE_URL`                                                   | Supabase project URL; required for authentication                                                  |
| `SUPABASE_PUBLISHABLE_KEY`                                       | Publishable or legacy anon key; no elevated key is needed                                          |
| `FRONTEND_URL`                                                   | Comma-separated trusted frontend origins, without paths; required                                  |
| `PORT`                                                           | API port, defaults to `8000`                                                                       |
| `NODE_ENV`                                                       | `development` locally; `production` for deployment                                                 |
| `COOKIE_SAME_SITE`                                               | Defaults to `lax`; use `none` only for a frontend and API on different sites over production HTTPS |
| `TRUST_PROXY`                                                    | Trusted proxy hop count; defaults to `0`. Set only to match the actual hosting network             |
| `CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_SECRET_KEY` | Cloudinary credentials; required in production                                                     |
| `VITE_BACKEND_URL`                                               | Frontend build-time API origin; defaults to `http://localhost:8000`                                |

Write requests must carry an `Origin` header matching `FRONTEND_URL`, including command-line API clients. Supabase session cookies are HTTP-only and secure in production; the SDK refreshes expiring sessions. The server resolves users and checks roles/ownership on each private request.

## Database upgrade

**Stop writes and take a database backup before applying this migration.** Do not run the old and new API against the database at the same time.

1. Configure `Server/.env` for the intended database and run `cd Server && npm run migrate`.
2. Resolve any reported blockers. These include normalized email collisions, invalid jobs, and missing/mismatched company ownership. A report with blockers prevents all migration writes.
3. Review the counts, then run `npm run migrate -- --apply` during maintenance.
4. Run the dry run again to confirm zero pending record changes. Start the new API and check `/health/ready`.

The migration normalizes emails, converts phones to strings, normalizes supported job types/statuses, removes orphan applications, and retains the **earliest application** for each `(job, applicant)` pair. Later duplicate decisions are discarded; inspect/export duplicates before applying if they matter. It removes the duplicated `jobs.applications` arrays and creates the unique application and search indexes. Phone digits already lost by numeric storage cannot be recovered automatically.

Legacy public resume URLs are removed from database profiles. Users must **upload their resumes again** to create protected Cloudinary assets. Removing a database URL does not revoke the original public asset: delete those legacy assets in Cloudinary separately, using the backup to identify them. The migration does not guess cloud asset IDs or delete cloud files. It is repeatable but not a multi-collection transaction; keep writes stopped and rerun after an interrupted migration.

The API also awaits index creation before accepting traffic; unresolved duplicate records therefore fail startup rather than silently allowing duplicate applications.

## Synthetic demo data

Use a dedicated, empty, non-production database:

```sh
cd Server
npm run seed:demo -- --confirm-demo
```

The script refuses production mode and a nonempty database. It creates a fictional company/job and these legacy profiles without passwords:

- `student@example.test`
- `recruiter@example.test`
- `other@example.test`

These addresses are test-only and cannot receive hosted email. For a real Supabase project, create demo accounts through signup with addresses you control. Existing profiles are linked only after the corresponding Supabase email is verified. See the [authentication guide](docs/SUPABASE_SETUP.md#existing-accounts-and-data).

## Tests and checks

```sh
npm --prefix Server run lint
npm --prefix Server test
npm --prefix Client run lint
npm --prefix Client run build
cd Client
npx playwright install chromium
npm run test:e2e
```

API tests start temporary MongoDB instances through `mongodb-memory-server`; the first run downloads a MongoDB binary. They exercise actual MongoDB queries/indexes, concurrent duplicate applications, authorization, safe responses, validation, uploads, cleanup, and repeatable migrations. Cloudinary is replaced with a test adapter. Auth tests use the official Supabase SDK against a local HTTP Auth-contract fixture; no project credentials or real emails are used.

Browser tests launch a separate temporary API/database plus Vite on dedicated test ports **4188 and 4187**. Tests cover student/recruiter journeys, company and job creation, refresh/direct links, combined filters, failed profile updates, logout/account switching, signup, and expired sessions. Set `PLAYWRIGHT_CHANNEL=chrome` to use an installed Chrome instead of downloading Chromium. They do not use the database configured in `.env` or real cloud uploads.

GitHub Actions runs lint, API tests, the frontend build, dependency audits, and Chromium tests on Node 22. Use `npm audit` in each package to check dependency advisories. Source can be formatted with `npm --prefix Client exec -- prettier --write Client/src Server` from the root.

## API behavior

Existing `/api/v1` paths are retained. Important additions and changes:

- `GET /user/auth-config` reports whether authentication credentials are configured.
- `POST /user/register` and `/user/login` use Supabase; `/user/verify`, `/user/resend`, `/user/forgot-password`, and `/user/reset-password` complete confirmation/recovery.
- `POST /user/photo` uploads a profile image after authentication.
- `GET /user/session` returns the current safe user profile, or 401.
- `GET /user/resume` authorizes the current user before issuing a short-lived download URL.
- `GET /application/:applicationId/resume` authorizes the owning recruiter before issuing a download URL.
- Public job responses contain company display data, never individual applications or private owner fields. Job details include `applicationCount`, `hasApplied`, and the current student's `applicationStatus`.
- List responses include `pagination: { page, limit, total, pages }`; default page size is 20 and maximum is 100. Job search combines `keyword`, `location`, `category`, `minSalary`, `maxSalary`, and `page`. Keyword search uses MongoDB's text index; category and location are bounded, escaped substring filters.
- Salaries are in LPA. Job types are `Full Time`, `Part Time`, `Contract`, or `Internship`; positions must be positive integers and experience may be zero.
- Errors use `{ success: false, message }` with 400/401/403/404/409/413/429/500 statuses. Missing or inaccessible owned records return 404.

Images must be JPG, PNG, or WebP; resumes must be PDFs. Both have a 5 MB limit and server-side file signature checks. Resume assets use Cloudinary authenticated storage. Ensure your Cloudinary account permits PDF delivery, then smoke-test uploads/downloads with synthetic files. Replaced assets and uploads whose database write fails are cleaned up; cleanup failures are logged and require operational follow-up. File signatures are a format check, not malware scanning.

## Deployment

For the frontend Vercel project, set Root Directory to either the repository root or `Client` (case sensitive). Both directories contain a `vercel.json` that explicitly installs frontend dependencies including Vite, runs the frontend build, and serves its `dist` directory with SPA fallback routing. These files override dashboard install/build/output settings, preventing a bare `vite build` from running at the repository root. Use Node.js 22.x in the project's build settings. Set `VITE_BACKEND_URL` to the deployed API origin before deploying; it is embedded during the build. Deploy the backend as a separate project with Root Directory `Server` and its required environment variables.

Build the frontend with the intended `VITE_BACKEND_URL`; deploy `Client/dist` with SPA fallback rewrites. Set `FRONTEND_URL` to the exact HTTPS frontend origin. Deploy the API with `cd Server && npm start`, or use its Vercel configuration. Startup validates configuration, connects to MongoDB, and creates indexes before serving. `/health/ready` returns 200 when MongoDB is connected and 503 otherwise. Startup logs the listening port; unexpected request failures and failed media cleanup are logged without returning internal errors to clients.

For different frontend/API sites, set `COOKIE_SAME_SITE=none` and `NODE_ENV=production`. Some browsers block third-party cookies; prefer a shared site or a same-origin API proxy. Verify login, refresh, logout, upload, and authorized resume download in the deployed browser before sharing the demo.

Rate limits currently use process-local memory (20 authentication attempts per 15 minutes and 300 API requests per minute per IP). They are suitable for a single-instance portfolio demo. Multi-instance/serverless deployments need a shared rate-limit store to enforce global quotas. Configure `TRUST_PROXY` to match the provider; do not trust arbitrary forwarding headers.

This work does not deploy a hosted instance or modify an existing remote database. Backups, monitoring/alerts, distributed rate limits, and additional privacy lifecycle controls should be added before onboarding real users.

## License

MIT. See [LICENSE](LICENSE).
