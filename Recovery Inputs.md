# CurrentCare — Recovery & Setup Guide (`Recovery Inputs.md`)

> **Document Purpose:** Self-contained recovery, configuration, restoration, and launch verification guide for **CurrentCare Electrical & Home Repairs**, derived directly from the verified repository implementation.  
> **Security Rule:** All sensitive, private, or account-specific placeholders in this file are intentionally left blank. Fill them in manually only inside your secure local `.env` (gitignored) or your hosting platform's Secrets / Environment Variables UI. **Never commit real keys, tokens, URLs, or personal/business email addresses to Git.**

---

## 1. Project Identification

| Item | Value / Reference |
|---|---|
| **Application Name** | CurrentCare Electrical & Home Repairs |
| **Purpose** | Two-page residential service & quote inquiry website for the Dallas–Fort Worth Metroplex with server-side validation, Cloudflare Turnstile verification, single-table Supabase persistence, and Resend business email notifications |
| **Repository URL** | `https://github.com/Sujay043/CurrentCare` |
| **Default / Target Branch** | `main` |
| **Final Verified Commit SHA** | `<!-- MANUAL INPUT: Enter Git commit SHA after verifying on GitHub or local clone -->` |
| **Workspace Project Memory** | `public/assets/aistudio/CurrentCare_Project_Memory_a32140ab.md` |
| **External Recovery Artifacts Reference** | `<!-- MANUAL INPUT: Link/path to external ZIP/Notion export if stored outside workspace -->` |

### Approved Design & Implementation References in Repository
These workspace reference files define the approved V10 visual design, project memory, and integration contract and **must remain unmodified**:
- `public/assets/aistudio/CurrentCare_Project_Memory_a32140ab.md` — Notion Project Memory export
- `public/assets/aistudio/currentcare_v10_design_13399882.md` — Approved V10 frontend implementation specification
- `public/assets/aistudio/currentcare_v10_0d878b28.html` — Original approved V10 HTML export
- `public/assets/aistudio/high_end_architectural_photography_of_a_bright_contemporary_residential_living_8b50bec6.png` — Approved local Hero image asset (served at `/assets/aistudio/high_end_architectural_photography_of_a_bright_contemporary_residential_living_8b50bec6.png`)
- `public/assets/aistudio/Currentcare_backend___Integration_prompt_ce018b3e.txt` — Staged backend & integration specification

---

## 2. Technical Setup & Architecture

### 2.1 Technology Stack (Verified Against `package.json`)
- **Runtime & Language:** Node.js (ESM `"type": "module"`, `@types/node` `^22.14.0`), TypeScript `^7.0.2`
- **Frontend:**
  - React `^19.0.1` + React DOM `^19.0.1`
  - Vite `^8.3.0` + `@vitejs/plugin-react` `^6.1.1`
  - Tailwind CSS `^4.3.3` + `@tailwindcss/vite` `^4.3.3`
  - `@fontsource/plus-jakarta-sans` `^5.3.0` (self-hosted font weights `400`–`800`; no external Google Fonts CDN)
  - `lucide-react` `^0.546.0` (icons)
- **Backend (`server.ts` & `server/`):**
  - Express `^4.21.2` (`createApiApp` mounted on `0.0.0.0:${PORT || 3000}`)
  - `dotenv` `^17.2.3` (loads `.env` on server startup)
  - `tsx` `^4.21.0` (runs `server.ts` in development and `tests/*.test.ts`)
  - `@supabase/supabase-js` `^2.120.0` (server-side PostgreSQL persistence)
  - `resend` `^6.41.0` (server-side business notification emails)
- **Scaffold Note:** `@google/genai` (`^2.4.0`), `motion` (`^12.23.24`), `autoprefixer` (`^10.4.21`), and `metadata.json` (`MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API`) exist from the base project scaffold; the CurrentCare application does **not** invoke Gemini APIs, `motion`, or `autoprefixer` at runtime.

### 2.2 Key Application Files
- `index.html` — HTML entry point and SEO/OpenGraph metadata
- `src/main.tsx` — React entry point and local Plus Jakarta Sans font imports
- `src/App.tsx` — Two-view SPA switcher (`home` / `service-request`) and category prefill state
- `src/components/Header.tsx`, `src/components/Footer.tsx` — Shared navigation header/drawer and policy footer
- `src/components/HomePage.tsx` — Approved V10 Homepage sections
- `src/components/ServiceRequestPage.tsx` — Full intake form, Turnstile execution, error banners, and outcome modal
- `src/data/currentcareData.ts` — Approved municipalities, service categories, time windows, process steps, FAQs, and hero image path
- `src/utils/serviceRequestValidation.ts` — Shared client/server validation and `America/Chicago` date logic
- `src/utils/turnstile.ts` — Explicit Turnstile script loader (`?render=explicit`) and `VITE_TURNSTILE_SITE_KEY` reader
- `src/services/serviceRequestSubmit.ts` — `fetch('/api/service-requests')` client with 20s timeout and UUID idempotency key generator
- `server.ts` — Express server entry point (mounts `vite.middlewares` in dev; serves `dist/` in `NODE_ENV=production`)
- `server/app.ts` — `POST /api/service-requests` orchestration, `32kb` JSON body limit, `Content-Type: application/json` guard, correlation IDs, trusted hostname resolution, Turnstile -> validation -> Supabase -> Resend pipeline
- `server/turnstileVerifier.ts` — Cloudflare Siteverify verifier with strict hostname and `service_request` action enforcement
- `server/supabaseRepository.ts` — Idempotent insert/replay/conflict repository and notification status updater
- `server/resendNotifier.ts` — Business HTML/text notification builder and Resend sender
- `supabase/sql/001_create_service_requests.sql` — Single-table PostgreSQL DDL + RLS lockdown

### 2.3 Prerequisites & Installation
- Node.js (v22 recommended) and `npm`
- Install dependencies:
  ```bash
  npm install
  ```

### 2.4 Verified Scripts & Commands (`package.json`)
| Command | Underlying Script | Purpose | Notes |
|---|---|---|---|
| `npm run dev` | `tsx server.ts` | Starts dev server on `0.0.0.0:${PORT:-3000}` | Serves both Vite dev app and `/api/service-requests` |
| `npm run build` | `vite build` | Compiles production frontend to `dist/` | `vite.config.ts` copies `src/assets` to `dist/src/assets` if present; embeds `VITE_*` vars at build time |
| `npm run start` | `node server.ts` | Starts production server on `0.0.0.0:${PORT:-3000}` | **Requires `NODE_ENV=production`** and prior `npm run build` so Express serves `dist/` |
| `npm run preview` | `vite preview` | Static Vite preview only | Does **not** run `/api/service-requests`; use `NODE_ENV=production npm run start` instead |
| `npm run lint` | `tsc --noEmit` | Full TypeScript static type check | Covers `src/`, `server/`, `tests/`, and `server.ts` |
| `npm test` | `node --import tsx --test tests/*.test.ts` | Runs all 6 automated test suites (26 tests) | Uses mocked Turnstile/Supabase/Resend boundaries + SQL & bundle secret checks |
| `npm run clean` | `rm -rf dist server.js` | Removes build output | Safe cleanup command |

### 2.5 Deployment Architecture Notes
- **Port & Binding:** `server.ts` binds to `0.0.0.0` on `Number(process.env.PORT ?? 3000)`.
- **Proxy Handling:** `server/app.ts` enables `app.set('trust proxy', 1)` and disables `x-powered-by`.
- **Production Mode:** Set `NODE_ENV=production`, run `npm run build` **with `VITE_TURNSTILE_SITE_KEY` available during the build**, and start with `npm run start`.
- **AI Studio / Container Note:** `vite.config.ts` disables Vite HMR and file watching when `DISABLE_HMR=true`. In AI Studio, user Secrets are injected into the managed runtime process; local `.env` files are gitignored via `.gitignore` (`.env*` excluding `!.env.example`).

---

## 3. Environment Configuration

All variables verified against `.env.example`, `server.ts`, `server/app.ts`, `server/turnstileVerifier.ts`, `server/supabaseRepository.ts`, `server/resendNotifier.ts`, and `src/utils/turnstile.ts`:

| Variable Name | Scope / Where Used | Classification | Required? | Purpose |
|---|---|---|---|---|
| `VITE_TURNSTILE_SITE_KEY` | Frontend (`src/utils/turnstile.ts`, bundled by Vite) | **Public frontend config** | **Yes** | Cloudflare Turnstile widget Site Key rendered in browser |
| `TURNSTILE_SECRET_KEY` | Backend (`server/turnstileVerifier.ts`) | **Private server secret** | **Yes** | Cloudflare Siteverify secret key (`POST /turnstile/v0/siteverify`) |
| `APP_URL` | Backend (`server/app.ts`) & hosting runtime | **Deployment configuration** | **Yes** | Full base URL (`https://...`) of the deployed app; used to derive trusted Turnstile hostname |
| `NG_ALLOWED_HOSTS` | Backend (`server/app.ts`) | **Deployment configuration** | Optional fallback | Comma-separated hostnames used only if `APP_URL` is not set |
| `SUPABASE_URL` | Backend (`server/supabaseRepository.ts`) | **Backend project configuration** | **Yes** | Supabase project HTTPS URL (`https://<project-ref>.supabase.co`) |
| `SUPABASE_SECRET_KEY` | Backend (`server/supabaseRepository.ts`) | **Private server secret** | **Yes** | Supabase server **Secret key** (`sb_secret_...`) or legacy `service_role` key; **never** use `sb_publishable_...` or `anon` |
| `RESEND_API_KEY` | Backend (`server/resendNotifier.ts`) | **Private server secret** | **Yes** | Resend API key used server-side to send business notification emails |
| `RESEND_FROM_EMAIL` | Backend (`server/resendNotifier.ts`) | **Backend sender config** | **Yes** | Verified sender address (e.g., `Display Name <address@verified-domain>`) |
| `RESEND_RECIPIENT_EMAIL` | Backend (`server/resendNotifier.ts`) | **Backend recipient config** | **Yes** | Business inbox email address that receives new request notifications |
| `PORT` | Backend (`server.ts`) | **Runtime config** | Optional | HTTP listening port (defaults to `3000`) |
| `NODE_ENV` | Backend (`server.ts`) | **Runtime config** | **Yes** (`production` in prod) | Controls Vite dev middleware vs static `dist/` serving |
| `DISABLE_HMR` | Vite dev server (`vite.config.ts`) | **Dev environment flag** | Optional | Set `"true"` to disable Vite HMR/watchers in managed containers |
| `GEMINI_API_KEY` | `.env.example` scaffold only | Unused by app | No | Legacy scaffold placeholder; not called by CurrentCare |

---

## 4. Manual Configuration Placeholders

Leave these placeholders blank in documentation and fill in your actual values **only** inside your hosting provider's Secrets/Environment Variables settings or your untracked local `.env` file.

### 4.1 Hosting Secrets / `.env` Input Template (All Sensitive Values Blank)
```dotenv
# Public Frontend Configuration (also required during `npm run build` for production)
VITE_TURNSTILE_SITE_KEY=

# Backend Turnstile Verification Secret
TURNSTILE_SECRET_KEY=

# Canonical Deployment URL for Turnstile Hostname Verification (auto-injected in AI Studio)
APP_URL=

# Supabase Server-Side Configuration (NEVER expose SUPABASE_SECRET_KEY to browser)
SUPABASE_URL=
SUPABASE_SECRET_KEY=

# Resend Server-Side Email Configuration
RESEND_API_KEY=
RESEND_FROM_EMAIL=
RESEND_RECIPIENT_EMAIL=

# Server Runtime (set NODE_ENV=production when running `npm run start`)
PORT=3000
NODE_ENV=
```

### 4.2 Account & Platform Placeholders (Fill Manually in External Dashboards)
| Provider / System | Field to Fill Manually | Where to Enter / Obtain It | Value (Leave Blank Here) |
|---|---|---|---|
| **GitHub** | Repository Clone URL / Final Commit SHA | GitHub `Sujay043/CurrentCare` (`main` branch) | |
| **Cloudflare Turnstile** | Widget Site Key | Cloudflare Dashboard → Turnstile → Widget Settings → enter into `VITE_TURNSTILE_SITE_KEY` | |
| **Cloudflare Turnstile** | Widget Secret Key | Cloudflare Dashboard → Turnstile → Widget Settings → enter into `TURNSTILE_SECRET_KEY` | |
| **Cloudflare Turnstile** | Allowed Deployment Hostname(s) | Cloudflare Dashboard → Turnstile → Widget → Hostname Management (exact hostname, no `https://` or path) matching `APP_URL` | |
| **Supabase** | Project Reference / Project URL | Supabase Dashboard → Project Settings → Data API → Project URL → enter into `SUPABASE_URL` | |
| **Supabase** | Database Password (dashboard/CLI recovery only; not used by app runtime) | Supabase Dashboard → Project Settings → Database | |
| **Supabase** | Server Secret Key (`sb_secret_...` or `service_role`) | Supabase Dashboard → Project Settings → API Keys → **Secret keys** (do **not** copy Publishable/anon key) → enter into `SUPABASE_SECRET_KEY` | |
| **Resend** | Verified Sending Domain | Resend Dashboard → Domains (verify DNS SPF/DKIM records) | |
| **Resend** | Sender Email (`From`) | Verified domain sender address → enter into `RESEND_FROM_EMAIL` | |
| **Resend** | Business Recipient Email (`To`) | Target business inbox → enter into `RESEND_RECIPIENT_EMAIL` | |
| **Resend** | API Key (Sending access) | Resend Dashboard → API Keys → enter into `RESEND_API_KEY` | |
| **Hosting Platform** | Deployed App Base URL | Cloud Run / AI Studio / host URL → enter into `APP_URL` | |

---

## 5. Cloudflare Turnstile Configuration

### 5.1 Implemented Widget & Verification Behaviour
- **Frontend (`src/utils/turnstile.ts`, `src/components/ServiceRequestPage.tsx`):**
  - Loads `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`.
  - Renders with:
    - `appearance: 'interaction-only'`
    - `execution: 'execute'`
    - `action: 'service_request'`
    - `theme: 'light'`
  - On form submit (after client validation passes), calls `api.reset(widgetId)` then `api.execute(widgetId)`.
  - If Cloudflare passes silently, submission proceeds without showing a checkbox; if Cloudflare requires interaction, `before-interactive-callback` displays the challenge prompt.
  - Sends the single-use `turnstileToken` to `POST /api/service-requests` and resets the widget after every attempt.
- **Backend (`server/turnstileVerifier.ts`, `server/app.ts`):**
  - Always runs **before** payload validation, Supabase persistence, or Resend delivery. Never accepts a `humanVerified` boolean.
  - Calls `https://challenges.cloudflare.com/turnstile/v0/siteverify` with a 10-second timeout.
  - Enforces:
    1. Non-empty token (`400 TURNSTILE_REQUIRED` if missing).
    2. Non-empty `TURNSTILE_SECRET_KEY` (`503 TURNSTILE_UNAVAILABLE` if missing).
    3. `success === true` (`403 TURNSTILE_FAILED` for rejected/expired/reused tokens; `503 TURNSTILE_UNAVAILABLE` for invalid secret or provider/network outage).
    4. Strict canonical hostname match against `resolveTrustedHostnames()` (`APP_URL` -> `NG_ALLOWED_HOSTS`). Incoming `Host` and `X-Forwarded-Host` headers are **never** trusted. If no trusted hostname is configured, fails closed (`503 TURNSTILE_UNAVAILABLE`).
    5. Strict action match: `responsePayload.action` must be present, non-empty, and equal `'service_request'` (`403 TURNSTILE_FAILED` with `missing_action` or `action_mismatch`).

### 5.2 Hostname Allowlisting
1. In Cloudflare Dashboard → Turnstile → select your widget → **Hostname Management**.
2. Add the exact hostname of every environment where users submit the form (hostname only — **no** `https://`, **no** trailing `/`, **no** path, **no** port).
   - Add your live preview / production hostname (taken from your `APP_URL`).
   - Add `localhost` / `127.0.0.1` only on a dedicated local/staging widget if testing locally without dummy keys.
3. Ensure `APP_URL` on the server contains that exact same hostname so Cloudflare's returned `hostname` matches `resolveTrustedHostnames()`.

### 5.3 Test vs. Production Configuration
- **Local / Non-Production Testing:** Cloudflare provides dedicated documentation test Site Keys and Secret Keys (e.g., always-pass, always-block, force-interactive) for isolated local testing. Remember that Turnstile test keys only test mechanics and provide **no** bot protection.
- **Production / Live Preview:** Must use a real **Managed** Turnstile widget Site Key (`VITE_TURNSTILE_SITE_KEY`) paired with its matching Secret Key (`TURNSTILE_SECRET_KEY`) and exact allowed hostname(s). Never leave test keys active in production.

---

## 6. Supabase Restoration & Database Setup

### 6.1 Exact SQL File & Table Details
- **SQL File Path:** `supabase/sql/001_create_service_requests.sql`
- **Table Name:** `public.service_requests` (single application table; no other tables exist or are permitted)

#### Schema Summary (`public.service_requests`)
- `id` — `uuid PRIMARY KEY DEFAULT gen_random_uuid()`
- `idempotency_key` — `uuid NOT NULL UNIQUE`
- `created_at` — `timestamptz NOT NULL DEFAULT now()`
- `request_type` — `text NOT NULL CHECK (request_type IN ('service', 'quote'))`
- `full_name` — `varchar(120) NOT NULL CHECK (char_length(btrim(full_name)) >= 5)`
- `phone` — `varchar(10) NOT NULL CHECK (phone ~ '^[0-9]{10}$')`
- `email` — `varchar(254) NOT NULL CHECK (char_length(btrim(email)) >= 3 AND btrim(email) ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')`
- `service_category` — `text NOT NULL CHECK (service_category IN ('electrical', 'plumbing', 'maintenance'))`
- `description` — `varchar(3000) NOT NULL CHECK (char_length(btrim(description)) >= 20)`
- `street_address` — `varchar(250) NOT NULL CHECK (char_length(btrim(street_address)) >= 1)`
- `city` — `text NOT NULL CHECK (city IN ('Dallas', 'Fort Worth', 'Arlington', 'Plano', 'Irving', 'Frisco', 'Richardson'))`
- `zip_code` — `varchar(5) NOT NULL CHECK (zip_code ~ '^[0-9]{5}$')`
- `preferred_date` — `date NOT NULL`
- `preferred_time_window` — `text NOT NULL CHECK (preferred_time_window IN ('flexible', 'morning', 'afternoon', 'late_afternoon'))`
- `notification_status` — `text NOT NULL DEFAULT 'pending' CHECK (notification_status IN ('pending', 'sent', 'failed'))`
- `notification_sent_at` — `timestamptz`
- `notification_error_code` — `varchar(60)`

#### Row-Level Security (RLS) & Access Model
- `ALTER TABLE public.service_requests ENABLE ROW LEVEL SECURITY;`
- `REVOKE ALL ON TABLE public.service_requests FROM anon, authenticated;`
- No permissive browser/public RLS policies exist. Only server-side requests authenticated with the Supabase **Secret key (`sb_secret_...`) / `service_role` key** may insert, select, or update rows.

### 6.2 Safe Database Restoration Instructions
1. Open your Supabase project → **SQL Editor**.
2. Copy the entire contents of `supabase/sql/001_create_service_requests.sql` and run it.
   - It uses `CREATE TABLE IF NOT EXISTS` and is safe/idempotent to execute against an existing database without dropping, truncating, or overwriting data.
   - **Never** run `DROP TABLE`, `TRUNCATE`, or grant `anon`/`authenticated` permissions on `public.service_requests`.
3. Verify in **Table Editor** / **Database → Tables** that `public.service_requests` exists with RLS enabled.
4. In **Project Settings → API Keys**, copy:
   - Project URL → `SUPABASE_URL`
   - **Secret key (`sb_secret_...`)** or legacy **`service_role`** key → `SUPABASE_SECRET_KEY`
   - **Critical Check:** Do **not** enter a `sb_publishable_...` or `anon` key in `SUPABASE_SECRET_KEY`. Doing so causes live server requests to fail with HTTP `401` / PostgreSQL `42501: permission denied for table service_requests` (`SUPABASE_AUTH_ERROR`).

---

## 7. Resend Email Notification Configuration

### 7.1 Required Configuration
- `RESEND_API_KEY`: Private Resend API key with permission to send emails (`server/resendNotifier.ts`).
- `RESEND_FROM_EMAIL`: Valid email or `"Name <email@domain>"` using a domain verified in your Resend account.
- `RESEND_RECIPIENT_EMAIL`: Business email address that receives submitted requests.

### 7.2 Email Format & Notification Behaviour
- **Recipients & Headers:**
  - `from`: `RESEND_FROM_EMAIL`
  - `to`: `[RESEND_RECIPIENT_EMAIL]` (single business recipient; no CC/BCC; no customer confirmation email is sent)
  - `replyTo`: Customer's submitted email (`record.email`)
- **Subject Format:**
  - Service request: `New Service Request — <Full Name>`
  - Quote request: `New Quote Request — <Full Name>`
- **Body Content:** Both HTML (all customer fields HTML-escaped via `escapeHtml()`) and plain text containing:
  1. Request information (`Request ID`, `Request type`, Dallas local timestamp formatted in `America/Chicago`, `Notification status`)
  2. Customer information (`Full name`, formatted + raw 10-digit `Phone`, `Email`)
  3. Service information (`Service category`, `Description`)
  4. Service location (`Street address`, `City, TX`, `ZIP Code`)
  5. Preferred scheduling (`Preferred date`, `Preferred time window`) + disclaimer that the submission is a request only and not a confirmed appointment.
- **Persistence & Failure Semantics (`server/app.ts`):**
  1. Row is always persisted first in Supabase with `notification_status = 'pending'`.
  2. If Resend succeeds: updates DB row to `notification_status = 'sent'`, sets `notification_sent_at`, returns HTTP `201` with `outcome: 'saved_and_notified'`. If updating the DB row to `'sent'` fails, DB remains `'pending'` and the API truthfully returns `outcome: 'saved_notification_pending'` (`notificationStatus: 'pending'`).
  3. If Resend fails: DB row is preserved, updated to `notification_status = 'failed'` with a short safe `notification_error_code` (never raw secrets/stack traces), and API returns HTTP `201` with `outcome: 'saved_notification_failed'` (or `'saved_notification_pending'` if the status update itself failed). No automatic email retries are triggered.
  4. Idempotent retries with the same `idempotencyKey` and identical payload return HTTP `200` (`idempotentReplay: true`) reflecting the persisted DB `notification_status` without inserting a second row or sending a duplicate email. Mismatched payloads with an existing `idempotencyKey` return `409 IDEMPOTENCY_CONFLICT`.

---

## 8. Ordered Restoration Procedure

Follow this exact sequence when restoring or deploying CurrentCare from scratch:

1. **Restore Source Code & Install Dependencies**
   ```bash
   git clone https://github.com/Sujay043/CurrentCare.git
   cd CurrentCare
   npm install
   ```
2. **Restore Supabase Database**
   - Create/select your Supabase project.
   - Run `supabase/sql/001_create_service_requests.sql` in the Supabase SQL Editor.
   - Confirm `public.service_requests` exists with RLS enabled and no `anon`/`authenticated` privileges.
   - Note your `SUPABASE_URL` and **Secret key** (`sb_secret_...` / `service_role`).
3. **Configure Resend**
   - Verify your sending domain in Resend.
   - Create a sending API key (`RESEND_API_KEY`) and confirm `RESEND_FROM_EMAIL` and `RESEND_RECIPIENT_EMAIL`.
4. **Configure Cloudflare Turnstile**
   - Create or verify a **Managed** Turnstile widget in Cloudflare.
   - Add your exact deployment hostname(s) under Hostname Management.
   - Copy `VITE_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`.
5. **Enter All Environment Variables & Secrets**
   - Populate all values from Section 3 / 4.1 in your hosting platform's Secrets UI (or untracked local `.env` for local runs).
   - Ensure `APP_URL` matches the deployed hostname.
6. **Run Automated Verification & Production Build**
   ```bash
   npm run lint
   npm test
   npm run build
   ```
   - Ensure `VITE_TURNSTILE_SITE_KEY` is present in the environment when `npm run build` runs so Vite bundles the public site key into `dist/`.
   - Confirm zero private secrets appear in `dist/assets/*.js`.
7. **Start or Redeploy the Server**
   - Development / AI Studio preview: `npm run dev`
   - Production runtime: `NODE_ENV=production npm run start`
8. **Run Live End-to-End Verification**
   - Open the deployed site in a browser (`GET /` returns HTTP `200`).
   - Navigate to **Service Request**, test invalid validation states, then submit one clearly marked synthetic **Service Request** and one **Quote Request** with a future Dallas date.
   - Verify: Turnstile succeeds -> API returns `201` (`saved_and_notified`) -> rows appear in `public.service_requests` with `notification_status = 'sent'` -> both formatted emails arrive in `RESEND_RECIPIENT_EMAIL` -> submitting an invalid/empty Turnstile token fails closed (`400`/`403`) without creating a DB row or sending an email.

---

## 9. Project Constraints & Scope Guardrails

Any future maintenance or recovery **must strictly preserve** these approved boundaries:

- **Two-Page Architecture Only:** `Homepage` (`#page-home`) and `Service Request` (`#page-service-request`) managed inside `src/App.tsx`. No extra pages or routes.
- **Approved Visual Design:** Preserve the approved V10 layout, tokens (`src/index.css`), shared `Header`/`Footer`, and local Hero image asset (`HERO_IMAGE_PATH`).
- **Approved Service Categories (3 only):**
  - `electrical` — Electrical Work
  - `plumbing` — Plumbing Support
  - `maintenance` — General Repairs
- **Approved DFW Municipalities (7 only):**
  - `Dallas`, `Fort Worth`, `Arlington`, `Plano`, `Irving`, `Frisco`, `Richardson` (Texas)
- **Form & Business Policy Rules:**
  - Exact 11 business fields (`requestType`, `fullName` 5–120 chars, `phone` normalized 10 digits without country code, `email` max 254 chars, `category`, `description` 20–3000 chars, `address` max 250 chars, `city`, `zipCode` 5 digits, `preferredDate` strictly `> today` in `America/Chicago`, `preferredWindow` in `['flexible', 'morning', 'afternoon', 'late_afternoon']`) + `turnstileToken` + `idempotencyKey`.
  - No pre-selected `requestType`, `category` (unless clicked from a Homepage service card), or `preferredWindow`.
  - Standard hours: Monday–Saturday, 8:00 AM – 6:00 PM; after-hours emergency requests subject to technician availability with additional dispatch charges.
  - Cash-only settlement upon job completion.
  - Online submission **never** confirms an appointment; CurrentCare contacts customers manually by phone or email.
- **Strict Exclusions (Do NOT Add):**
  - No customer accounts, authentication/login, or `users` table
  - No custom admin dashboard
  - No automatic appointment booking or Calendly integration
  - No payment processing, billing workflow, or Stripe
  - No customer confirmation/acknowledgment emails
  - No CRM, n8n, Google Analytics (GA4), Search Console, or unapproved third-party integrations
  - No fabricated phone numbers, street addresses, reviews, licenses, certifications, insurance claims, or staff identities

---

## 10. Current Verification Baseline & Final Launch Checklist

### 10.1 Verified Recovery Baseline (Current Workspace)
- **Verified in automated/local checks:**
  - `npm run lint` (`tsc --noEmit`, plus `--strict --noUnusedLocals --noUnusedParameters`): passed with 0 errors across frontend, backend, and tests.
  - `npm test` (`tests/stage1-frontend.test.ts` through `tests/stage6-e2e.test.ts`): **26/26 passed** (using mocked Turnstile, Supabase, and Resend boundaries + SQL static verification and `dist/` bundle secret scan).
  - `npm run build` (`vite build`): passed; `dist/assets/*.js` scanned clean with zero private env names/secrets; self-hosted Plus Jakarta Sans fonts and local hero image asset bundled/copied.
  - `bun audit`: 0 vulnerabilities across 275 checked packages.
- **Verified on live port-3000 dev server (`tsx server.ts`):**
  - `GET /` returned HTTP `200`.
  - `VITE_TURNSTILE_SITE_KEY` is active and injected into the served Vite module (`src/utils/turnstile.ts`).
  - `POST /api/service-requests` with empty `turnstileToken` failed closed (`400 TURNSTILE_REQUIRED`).
  - `POST /api/service-requests` with a synthetic `turnstileToken` reached Cloudflare Siteverify and returned `403 TURNSTILE_FAILED` (proving `TURNSTILE_SECRET_KEY` and `APP_URL` are active in the managed server runtime and Siteverify is reachable).
- **Requires manual browser verification (cannot be triggered from non-browser probes):**
  - Because `POST /api/service-requests` enforces real Cloudflare Turnstile verification before validation, database writes, or email sending (and managed Secrets are isolated from bash subshells), live **Supabase** insertion (`public.service_requests`) and live **Resend** email delivery could not be verified directly via CLI probes.
  - Submit one synthetic test request from the live browser preview to confirm the full `Turnstile -> Supabase -> Resend` chain end-to-end (`201 saved_and_notified`).

### 10.2 Final Launch Checklist
- [ ] `git` repository commit SHA verified and recorded in Section 1.
- [ ] `supabase/sql/001_create_service_requests.sql` executed on target Supabase project; `public.service_requests` exists with RLS enabled and zero `anon`/`authenticated` grants.
- [ ] `SUPABASE_URL` and a valid Supabase **Secret key (`sb_secret_...` or `service_role`)** set in server secrets (never a `sb_publishable_...` key).
- [ ] Cloudflare Turnstile **Managed** widget created with real keys (`VITE_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`) and exact deployment hostname allowlisted in Cloudflare Dashboard.
- [ ] `APP_URL` matches the exact deployment hostname.
- [ ] `RESEND_API_KEY`, verified `RESEND_FROM_EMAIL`, and `RESEND_RECIPIENT_EMAIL` configured in server secrets.
- [ ] `npm run lint`, `npm test`, and `npm run build` (with `VITE_TURNSTILE_SITE_KEY` set) all pass cleanly, and `dist/` contains zero server secrets.
- [ ] Application starts cleanly (`NODE_ENV=production npm run start` or managed host start) and serves both `/` and `POST /api/service-requests`.
- [ ] Live browser smoke test confirms: Homepage loads with local Hero image, validation errors render clearly, Turnstile runs on submit, `POST /api/service-requests` returns `201` (`saved_and_notified`), database row matches with `notification_status = 'sent'`, business email arrives cleanly, and synthetic test rows are cleaned up afterward if desired.
