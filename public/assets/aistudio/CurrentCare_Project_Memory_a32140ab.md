# CurrentCare Project Memory

# 1. Project Identity and Status

- **Project:** CurrentCare Electrical & Home Repairs
- **Project type:** Fictional US local home-services website and Phase 4 demonstration project.
- **Project status (2026-11-30):** **Implementation complete according to the user; manual end-to-end submission test successful according to the user; project work is being closed.** The user reports that the coding agent completed its implementation/audit, one issue was identified and corrected, and a manual form submission successfully passed Cloudflare Turnstile's test environment, created a row in Supabase, and delivered the business notification through Resend.
- **Closure status:** Implementation and the user's manual integration test are complete. The final recovery package is not yet assembled. The user explicitly deferred creation of Recovery [Inputs.md](http://Inputs.md) to a later step. Do not treat that file as already created.
- **Repository synchronization warning:** The latest GitHub main snapshot inspected on 2026-11-30 is commit e211f826185f2cabac575b9f817496ec8e0549ef (feat: integrate backend services for request submission). No later commit was visible. The user reports a subsequent fix and successful manual test, but that later fix is not represented by a newer visible GitHub commit. Before making the final ZIP/recovery archive, sync and commit the exact working version that passed the user's test, then update this record with its actual commit SHA. Do not use an older commit as the final archive without checking it.
- **Repository:** [https://github.com/Sujay043/CurrentCare](https://github.com/Sujay043/CurrentCare)
- **Branch last inspected:** main
- **Business market:** Dallas–Fort Worth (DFW), Texas, USA.
- **Approved service cities:** Dallas, Fort Worth, Arlington, Plano, Irving, Frisco, and Richardson, Texas, USA.
- **Business hours:** Monday–Saturday, 8:00 AM–6:00 PM. No separately confirmed holiday schedule.
- **Business identity:** Fictional demonstration business. Real business phone, email, public address, tagline, and factual business credentials have not been established. Do not treat sample values as real.
- **Primary objective:** Provide a small-business website that explains approved home services and accepts service/quote inquiries for manual business review and follow-up.
- **Decision authority:** The user retains final authority over scope and decisions.
- **Repository Project Memory:** Not enabled. It remains optional and disabled unless the user explicitly enables it. Notion Project Memory is the project's central knowledge record.

## 2. Project Overview

CurrentCare is a fictional local home-services provider serving the approved DFW cities. The website consists of exactly two pages: Homepage and Service Request.

**Confirmed customer journey**

1. A customer submits a service request or quote request, or contacts the business directly.
2. CurrentCare reviews the request.
3. The business contacts the customer manually by phone or email.
4. The customer and business discuss the work and arrange/confirm an appointment.
5. The service is performed.

A form submission and its preferred date/time are requests only. They do not book, reserve, or confirm an appointment.

**Business communication constraints**

- Do not invent licences, certifications, insurance, years of experience, customer counts, guarantees, reviews, testimonials, staff identities, or business history.
- A general team section may be shown, but do not invent named team members or biographies.
- Brand story, mission, and values may be written as general brand copy without implying unsupported historical facts.
- Clearly identify fictional contact/business details as placeholders until replaced and verified for any real-world launch.

## 3. Requirements and Scope

### 3.1 Approved services

**Electrical**

- Wiring and rewiring.
- Switches, sockets, and electrical outlets.
- Lighting and fixture installation.
- Electrical troubleshooting and repairs.

**Plumbing**

- Drainage and clog issues.
- Toilet repairs.
- Bathroom fixture repairs.

**General repairs / maintenance**

- Minor household maintenance only.

**Explicit exclusions**

- Leak repair and faucet repair.
- Door or window repair.
- Furniture, cabinet, or wall mounting.
- Unapproved panel/breaker work or any other unapproved service.
- Any additional service category without user approval.

### 3.2 Service area, hours, and emergency policy

- Only Dallas, Fort Worth, Arlington, Plano, Irving, Frisco, and Richardson, Texas, USA.
- Normal hours: Monday–Saturday, 8:00 AM–6:00 PM.
- After-hours requests may be accepted subject to availability; additional charges may apply.
- Do not claim 24/7 service, guaranteed emergency response, or guaranteed after-hours availability.
- Do not claim county-wide coverage beyond the seven approved cities.

### 3.3 Website pages and navigation

Exactly two initial pages:

1. **Homepage** — business introduction, approved services, customer process, service area/hours, qualified emergency policy, story/mission/values, general team section, FAQs, calls to action, contact details, and footer.
2. **Service Request** — one shared form for service and quote requests, with validation, loading, success, verification-failure, and submission-failure states.

Desktop, tablet, mobile, and intermediate widths are responsive views of these two pages, not additional pages.

Approved CTA labels:

- Request a Service
- Book a Service
- Get a Free Quote
- Contact Us

“Book a Service” must lead into the request/contact process and must not imply instant booking.

### 3.4 Final service/quote form contract

One shared form; no duplicated service and quote forms. All listed customer fields are required, and request type/time window must be explicitly selected.

| Field | Final rule |
| --- | --- |
| Request type | Required; explicitly select service or quote |
| Full name | Required; minimum 5 trimmed characters; maximum 120 |
| Phone | Required; exactly 10 US digits after permitted formatting normalization; no country code |
| Email | Required; valid email format; maximum 254 characters |
| Service category | Required; electrical, plumbing, or maintenance |
| Description | Required; minimum 20 trimmed characters; maximum 3,000 |
| Street address | Required; maximum 250 characters |
| City | Required; exactly one of the seven approved cities |
| ZIP Code | Required; exactly five US digits |
| Preferred date | Required; strictly future in America/Chicago (tomorrow or later; today and past dates invalid) |
| Preferred time window | Required; explicitly select flexible, morning, afternoon, or late_afternoon |

Other form rules:

- No photo/file upload.
- No customer login or account.
- No always-visible human-verification checkbox.
- Cloudflare Turnstile runs automatically on submit; show an interactive challenge only when Cloudflare requires it.
- Preserve form entries after recoverable submission errors.
- Preferred date/time are customer preferences only; the business manually arranges and confirms appointments.

### 3.5 Pricing, payments, and guarantee

- Do not display service prices or invent price ranges.
- The business reviews the described issue and provides an estimate.
- “Get a Free Quote” is an approved CTA; do not invent additional quote conditions.
- Cash-only is the business payment policy after service completion.
- No online payment, checkout, payment collection, Stripe, billing workflow, service-fee notice, pending-fee message, or payment-related form field/acknowledgement.
- Selected services have a guarantee, but its duration, eligibility, exclusions, and terms are undefined. Do not invent them; terms are available on request.

### 3.6 Explicitly out of scope

- Extra website pages, custom admin dashboard, customer accounts/login.
- Automatic appointment booking or calendar availability.
- Calendly, WhatsApp, CRM, n8n, GA4, Google Search Console, Stripe, or other unapproved integrations.
- Online payments or payment collection.
- Photo uploads.
- Unapproved services or unsupported business claims.

## 4. Decisions and Change History

| Date | Decision / event | Status | Reason / impact |
| --- | --- | --- | --- |
| 2026-11-14 to 2026-11-17 | Established CurrentCare as a fictional DFW home-services business with limited electrical, plumbing-fixture, and minor maintenance services. | Confirmed | Defines the business concept and service boundaries. |
| 2026-11-17 | Confirmed manual request → review → contact → appointment → service process. | Confirmed | A preferred date/time is not a booked appointment. |
| 2026-11-17 | Selected exactly three integrations: Cloudflare Turnstile, Supabase, and Resend. | Confirmed | Matches the actual request-submission workflow. |
| 2026-11-17 | Excluded Calendly, CRM, n8n, GA4, Google Search Console, and Stripe from CurrentCare. | Confirmed | Avoids unrelated integrations and payment/scheduling scope. |
| 2026-11-28 | Confirmed seven DFW service cities, Monday–Saturday 8 AM–6 PM hours, and qualified after-hours wording. | Confirmed | Establishes service coverage and availability claims. |
| 2026-11-28 | Confirmed fictional business details must be labelled and replaced/verified before real launch; no fabricated reviews, credentials, staff identities, or unsupported claims. | Confirmed | Preserves truthful presentation. |
| 2026-11-28 | Confirmed exactly two pages and one shared service/quote request form. | Confirmed | Fixes the initial product scope. |
| 2026-11-28 | Confirmed cash-only payment after service, no displayed prices, estimates after review, and selected-service guarantee with undefined terms. | Confirmed | Excludes online payment and invented pricing/guarantee details. |
| 2026-11-30 | Approved V10 as the final unified Google Stitch design and completed the design handoff. | Confirmed | No redesign phase is required. |
| 2026-11-30 | Finalized the required form fields and validation rules in Section 3.4, including five-digit US ZIP, 10-digit phone, minimum name/description lengths, and strictly future dates. | Confirmed | Establishes the frontend/backend validation contract. |
| 2026-11-30 | Confirmed Turnstile Managed mode, execute-on-submit, interaction-only appearance, and no visible always-on verification checkbox. | Confirmed | User-facing verification remains automatic unless Cloudflare requires interaction. |
| 2026-11-30 | Confirmed processing order: Turnstile → server validation → Supabase persistence → Resend business notification. | Confirmed | Persist first; email failure must not discard the request. |
| 2026-11-30 | Confirmed one business notification only; no customer acknowledgement email. | Confirmed | Limits email to internal business notification. |
| 2026-11-30 | User reports coding-agent checks identified one issue, which the user corrected; subsequent manual submission succeeded with Turnstile test environment, Supabase row creation, and Resend email delivery. | User-reported completion | Records the final manual end-to-end result without inventing the exact defect or claiming independent provider-dashboard access. |
| 2026-11-30 | User declared project work complete and requested closure of Project Memory; Recovery Inputs generation is deferred to a later step. | Confirmed | Implementation is closed; recovery-package assembly remains a separate later task. |

Historical exploratory ideas for broader services or realistic but unlabeled sample identities/reviews are superseded by the current approved scope and truthful-content rules. Do not restore them without explicit approval.

## 5. Design and User Experience

**Final approved design:** CurrentCare V10. The design phase is complete. Do not restart, redesign, or create alternate versions unless the user explicitly reopens design work.

**Unified design scope**

- One Google Stitch project.
- Exactly two pages: Homepage and Service Request.
- Responsive desktop, tablet, mobile, and intermediate-width presentations.
- Shared header, footer, branding, and navigation.
- Preserve approved page structure and interactions.

**V10 design system**

- Forest-green/mint palette: primary #00473b, primary-container #1e5f52, surface #f6faf6.
- Plus Jakarta Sans typography.
- Material Symbols Outlined iconography in the approved design handoff.
- Responsive layouts, shared navigation/header/footer, FAQ accordion, mobile navigation, service-card category prefill, form states, and success dialog.
- Motion and reduced-motion behaviour, keyboard/focus behaviour, and form feedback are described in the matching Markdown specification.

**Final design artifacts**

- Original workflow artifact names: currentcare_v10.html and currentcare_v10_[design.md](http://design.md).
- Matching files currently visible in the GitHub repository:
    - public/assets/aistudio/currentcare_v10_0d878b28.html
    - public/assets/aistudio/currentcare_v10_design_[13399882.md](http://13399882.md)
- Preserve the original HTML export and matching Markdown as a version-consistent pair. Do not edit the raw approved export in place or combine files from different design versions.
- The actual local hero image visible in the repository tree is public/assets/aistudio/high_end_architectural_photography_of_a_bright_contemporary_residential_living_8b50bec6.png.

**Design/business constraints**

- Use only the approved services and seven approved cities.
- Do not add unapproved panel/breaker work, faucet/leak repair, broad general-repair claims, or county-wide coverage.
- No cash acknowledgement checkbox or billing/payment content on the request form.
- After-hours copy must qualify availability and possible additional charges.
- A form success state may confirm receipt only; it must not claim a confirmed appointment.
- The design's prototype/demo behaviour is not evidence of production functionality. The actual working frontend/backend flow is implemented separately.

## 6. Technical Architecture and Implementation

**Repository and stack observed in GitHub main at commit e211f826185f2cabac575b9f817496ec8e0549ef (2026-11-30):**

- Repository: [https://github.com/Sujay043/CurrentCare](https://github.com/Sujay043/CurrentCare)
- Branch: main
- Frontend: React 19, TypeScript, Vite 8, Tailwind CSS 4.
- Backend: Node.js with Express 4 and TypeScript; tsx is used for development execution.
- Supabase client: @supabase/supabase-js.
- Email client: resend.
- Other visible dependencies include @google/genai, lucide-react, motion, and Plus Jakarta Sans font package.
- Lockfile present: bun.lock.
- No root [README.md](http://README.md) was present in the inspected GitHub tree.
- package.json project name remains react-example; this is metadata, not the CurrentCare brand.

**Main implementation paths**

- server.ts — loads environment configuration, constructs the real provider adapters, creates the Express app, attaches Vite middleware outside production, and serves dist in production.
- server/app.ts — POST /api/service-requests, correlation IDs, request handling, validation, persistence, notification orchestration, and error responses.
- server/turnstileVerifier.ts — Cloudflare Siteverify adapter.
- server/supabaseRepository.ts — Supabase persistence and idempotency.
- server/resendNotifier.ts — business notification composition and Resend delivery.
- server/types.ts — backend contracts.
- server/foundationProviders.ts — unconfigured and in-memory test/fallback adapters; these are not the production persistence implementation.
- src/components/HomePage.tsx and src/components/ServiceRequestPage.tsx — the two page interfaces.
- src/services/serviceRequestSubmit.ts — frontend POST request to /api/service-requests.
- src/utils/serviceRequestValidation.ts — shared form validation/normalization, including Dallas timezone date validation.
- src/utils/turnstile.ts — browser Turnstile loading/widget integration.
- src/types/currentcare.ts — form and API contracts.
- supabase/sql/001_create_service_requests.sql — single-table Supabase schema and RLS setup.
- tests/stage1-frontend.test.ts through tests/stage6-e2e.test.ts — staged frontend, backend, provider-adapter, and end-to-end harness tests.

**API and processing**

- Endpoint: POST /api/service-requests.
- JSON request includes the normalized form values, a real Turnstile token, and a UUID idempotency key.
- Backend processing order is strictly: Turnstile verification → server-side validation → Supabase persistence → Resend notification.
- Correlation IDs are returned in responses and the X-Correlation-Id header.
- Duplicate submissions are protected by the idempotency UUID; reuse with different request data is rejected.
- The backend distinguishes database failure from notification failure. If the request is stored but Resend fails, the stored row must remain available and the visitor must not be told that notification succeeded.
- No customer acknowledgement email is sent.
- Preferred date/time are requests only, not appointment confirmation.

**Package scripts visible in the inspected package.json**

- dev: tsx server.ts
- start: node server.ts
- build: vite build
- preview: vite preview
- lint: tsc --noEmit
- clean: rm -rf dist server.js
- There is no test script in the inspected package.json, although six staged test files are present. The exact command used by the coding agent for its tests was not supplied in the current record. Do not assume npm test or bun test works without confirming it.
- The deployment platform/runtime and production start command should be confirmed against the final synchronized repository when preparing Recovery Inputs.

**Repository synchronization note**
The user reports a later code correction and successful manual end-to-end testing, but GitHub main still points to commit e211f826185f2cabac575b9f817496ec8e0549ef at the last inspection. The exact post-fix source is therefore not established by the visible GitHub snapshot. The final recovery archive must use the exact tested working version and record its commit SHA.

## 7. Integrations and External Services

Exactly three integrations are in scope.

| Integration | Responsibility | Final reported state |
| --- | --- | --- |
| Cloudflare Turnstile | Automatic bot verification on form submit; backend Siteverify before validation/persistence. | User reports successful manual form verification using Cloudflare's test-site/test-key environment. |
| Supabase | Store valid service and quote requests in public.service_requests. | User reports a successful manual form submission created a row in Supabase. |
| Resend | Send one internal business notification after successful persistence. | User reports the notification email was successfully delivered and received. |

**Cloudflare Turnstile**

- Managed mode.
- Browser execution occurs on submit.
- Appearance: interaction-only; show an interactive challenge only when Cloudflare requires it.
- No always-visible human-verification checkbox.
- Public site key is browser configuration; private secret remains server-side.
- Backend calls the official Siteverify endpoint and checks the token result, hostname, and configured action.
- Tokens are single-use; expired, reused, missing, or invalid tokens must fail closed.
- User manually confirmed the Turnstile test environment worked in the successful form submission.
- This is a user-reported test-environment verification, not a claim that a real production hostname or production keys have been independently verified.

**Supabase**

- Exactly one application table: public.service_requests.
- Server-side access only, using SUPABASE_URL and SUPABASE_SECRET_KEY.
- RLS enabled; anonymous and authenticated direct table privileges revoked; no browser-side database access.
- No Supabase Auth, users table, user_id, or custom admin dashboard.
- User manually confirmed that a successful form submission created a row in the configured Supabase project.

**Resend**

- One internal notification email to the configured business inbox.
- Sender configured through RESEND_FROM_EMAIL.
- Recipient configured through RESEND_RECIPIENT_EMAIL.
- API key is server-only.
- Reply-To is the customer's submitted email.
- Email contains request ID, Dallas-local submission timestamp, request type, customer contact details, service category/description, address/city/ZIP, and preferred date/time.
- Subject distinguishes service request from quote request.
- Email explicitly states that the submission is not a confirmed appointment.
- HTML and plain-text bodies are generated; customer-provided HTML content is escaped.
- No CC/BCC and no customer acknowledgement email.
- User manually confirmed that the business notification email was received after form submission.

**Failure behaviour**

- Turnstile failure: reject; no database write or email.
- Server validation failure: reject; no database write or email.
- Supabase persistence failure: do not send email.
- Resend failure after persistence: preserve the row, record notification failure where possible, and do not claim that the email was sent.
- Idempotent retry must not create duplicate requests or duplicate notifications.

No other third-party integrations are approved for CurrentCare.

## 8. Data and Configuration

### 8.1 Supabase table

SQL file: supabase/sql/001_create_service_requests.sql

One table: public.service_requests.

| Column | Type | Purpose |
| --- | --- | --- |
| id | uuid | Primary key, generated automatically |
| idempotency_key | uuid | Unique duplicate-submission protection |
| created_at | timestamptz | Submission timestamp |
| request_type | text | service or quote |
| full_name | varchar(120) | Customer name |
| phone | varchar(10) | Normalized 10-digit phone |
| email | varchar(254) | Customer email |
| service_category | text | electrical, plumbing, or maintenance |
| description | varchar(3000) | Request description |
| street_address | varchar(250) | Property address |
| city | text | One of the seven approved cities |
| zip_code | varchar(5) | Five-digit US ZIP |
| preferred_date | date | Requested future date |
| preferred_time_window | text | flexible, morning, afternoon, or late_afternoon |
| notification_status | text | pending, sent, or failed |
| notification_sent_at | timestamptz | Notification success timestamp |
| notification_error_code | varchar(60) | Safe categorized failure code |

The SQL includes required constraints, a unique idempotency key, RLS enablement, and revocation of direct anon/authenticated table privileges. The SQL uses CREATE TABLE IF NOT EXISTS; it does not replace or drop an existing table.

### 8.2 Environment variable names

These exact names are present in the inspected .env.example. Actual values are not stored in Project Memory.

| Variable | Use | Exposure |
| --- | --- | --- |
| GEMINI_API_KEY | Gemini API access used by the app/AI Studio environment | Secret |
| APP_URL | App/Cloud Run URL and hostname fallback configuration | Configuration |
| VITE_TURNSTILE_SITE_KEY | Cloudflare browser widget site key | Public |
| TURNSTILE_SECRET_KEY | Cloudflare Siteverify secret | Server-only secret |
| SUPABASE_URL | Supabase project URL | Configuration |
| SUPABASE_SECRET_KEY | Supabase server-side secret key | Server-only secret |
| RESEND_API_KEY | Resend API access | Server-only secret |
| RESEND_FROM_EMAIL | Configured notification sender | Configuration |
| RESEND_RECIPIENT_EMAIL | Business notification recipient | Configuration |

The .env.example comments state that Google AI Studio injects GEMINI_API_KEY and APP_URL at runtime. Verify the actual target hosting environment when restoring.

**Security**

- Never store real keys, tokens, passwords, or database credentials in Notion, ChatGPT, source files, Git history, screenshots, test output, or logs.
- Configure private values only in the hosting/provider secret manager.
- VITE_ values are exposed to the browser; only the public Turnstile site key belongs there.
- Supabase and Resend private keys must remain server-side.
- Recovery Inputs must contain names and blank placeholders only, never actual values.

### 8.3 Business launch data still unresolved

The project is a fictional demo. Before presenting it as a real business, replace and verify:

- Actual business phone number and email.
- Public business address, only if one should be displayed.
- Real domain and production hostname.
- Verified Resend sender domain/address and intended recipient.
- Final tagline and approved brand/story copy.
- Any sample business/contact data and any claims that could be interpreted as factual.

## 9. Testing and Verification

**Final user-reported manual verification (2026-11-30)**

- The coding agent ran its implementation/test workflow.
- One issue was identified; the user corrected it.
- The user then manually submitted the website form.
- Cloudflare Turnstile's test environment successfully verified the submission.
- A corresponding row was successfully created in Supabase.
- Resend successfully delivered the business notification email, which the user received.
- The user reports that the complete flow is now working properly.

**Evidence boundary**

- These are explicit user-reported manual results. ChatGPT did not independently access the user's Cloudflare dashboard, Supabase table, Resend delivery logs, or inbox during this final verification.
- The exact defect and fix, test request ID, test timestamp, and coding-agent test command/output were not provided; do not invent them or include customer personal data.
- The latest visible GitHub main snapshot remains commit e211f826185f2cabac575b9f817496ec8e0549ef, so the post-fix working version still needs to be synchronized to GitHub before final archival.
- Six staged test files are present in the inspected repository. package.json did not define a test script at that commit. The exact automated test invocation and final pass output should be included in the later recovery record if available.

**Manual end-to-end acceptance flow**

1. Open the actual running site.
2. Submit a valid synthetic service or quote request.
3. Confirm Turnstile completes, including interactive fallback only if required.
4. Confirm the backend accepts the request.
5. Confirm exactly one matching row appears in public.service_requests.
6. Confirm the business notification arrives through Resend.
7. Confirm the email identifies the request and clearly says it is not a confirmed appointment.
8. Confirm no customer acknowledgement email is sent.
9. Confirm the UI reports the correct outcome.

**Failure/regression cases to retain for future restoration**

- Missing, invalid, expired, reused, or hostname/action-mismatched Turnstile token.
- Invalid server-side form data.
- Supabase persistence failure.
- Resend delivery failure after successful persistence.
- Duplicate retry with the same idempotency key.
- Same idempotency key with conflicting data.
- Responsive Homepage and Service Request layouts and navigation.
- No private keys in browser bundles, source control, or logs.

Do not describe mocked provider tests as live provider verification. Do not describe the Cloudflare test environment as production-domain verification.

## 10. Issues, Risks, and Blockers

**Project scope blockers:** None reported for the completed demonstration flow.

**Remaining closure and launch considerations**

1. **GitHub synchronization before archive:** The latest visible main commit is e211f826185f2cabac575b9f817496ec8e0549ef. The user reports a later fix and successful manual test, but no newer commit is visible. Sync the exact tested working version to GitHub and record its commit SHA before generating the final project ZIP or Recovery Inputs.
2. **Fictional business identity:** Actual phone, email, public address, domain, and factual business details remain unverified. The website must remain clearly a demo until these are replaced/verified.
3. **Production provider configuration:** The successful manual test used Cloudflare's test environment. Before any real production launch, configure and verify the production hostname/site key/secret, Supabase production project, and verified Resend sender/recipient.
4. **Credential hygiene:** A prior project review flagged provider credential values in a Notion DevLab Notes page. Treat any exposed credential as compromised. Rotate/revoke it at the provider, update the hosting secret, and remove plaintext from Notion. Completion of rotation/removal has not been confirmed in the project record. Never copy the values into this page.
5. **Recovery package:** The final archive and Recovery [Inputs.md](http://Inputs.md) are not yet assembled. The user explicitly wants Recovery Inputs generated later, after this Project Memory update.
6. **Test command documentation:** The inspected GitHub package.json has no test script despite the presence of six stage test files. Record the exact successful test command/output when the final tested repository is synchronized.

**Non-blocking business decisions still undefined**

- Final tagline and brand story/mission/values.
- Whether a public street address should be displayed.
- Selected-service guarantee duration, eligibility, and exclusions.
- Any real business-specific quote conditions.

**Risk controls**

- No false appointment confirmation.
- No unapproved services or geographic claims.
- No invented credentials, reviews, testimonials, staff, or business history.
- No lost request if Resend fails after Supabase persistence.
- No secrets in documentation or source control.
- No unrelated pages, integrations, dashboards, accounts, payments, or scheduling workflows.

## 11. Progress and Milestones

| Milestone | Final status | Notes |
| --- | --- | --- |
| Business concept and service scope | Complete | Fictional DFW home-services business; approved services and exclusions documented. |
| Customer journey and manual appointment model | Complete | Request → review → contact → manual appointment arrangement. |
| Two-page inventory and core content | Complete | Homepage and Service Request only. |
| Form field and validation contract | Complete | Required fields and exact constraints recorded in Section 3.4. |
| V10 unified Google Stitch design | Complete | User-approved final design. |
| Design handoff artifacts | Complete | Original HTML and matching Markdown recorded in Section 5. |
| Frontend implementation | Complete — user-reported | User reports coding-agent implementation completed and form manually tested. |
| Backend implementation | Complete — user-reported | Real request endpoint and provider adapters are in the repository snapshot; final post-fix commit sync remains pending. |
| Cloudflare Turnstile | Manually tested — user-reported | Successful form verification using Turnstile test environment. |
| Supabase persistence | Manually tested — user-reported | Successful manual submission created a database row. |
| Resend notification | Manually tested — user-reported | Business notification email successfully received. |
| Coding-agent audit/fix | Complete — user-reported | One issue was identified and corrected; exact defect/fix not captured. |
| User end-to-end test | Successful — user-reported | One manual submission completed the Turnstile → Supabase → Resend flow. |
| Notion Project Memory | Final update in progress | This update records completed project state and recovery plan. |
| GitHub final post-fix synchronization | Pending | Current visible main commit predates the user-reported fix. |
| Final archive ZIP and Notion export | Pending | To be assembled after final repository synchronization. |
| Recovery [Inputs.md](http://Inputs.md) | Deferred by user | Generate in a later step after inspecting the final tested repository. |

**Project closure decision:** Close the implementation/build phase. Keep the project recoverable through this page and the final five-item archive plan. Do not mark the entire recovery package as complete until the post-fix repository is synchronized and the remaining archive items are produced.

## 12. Lessons Learned

- A request form is not an appointment-booking system. Preferred date/time are requests, not confirmed slots.
- Select only integrations required by the actual workflow; do not install every tool in the wider development stack.
- The correct processing order is Turnstile verification, server validation, Supabase persistence, then Resend notification.
- Persistence and email notification are separate outcomes. A notification failure must not erase a successfully stored request.
- A frontend success screen, design prototype, or mocked provider test does not prove real persistence or email delivery. The user's successful manual submission is the relevant end-to-end evidence recorded here.
- Distinguish user-reported verification from independently inspected provider evidence.
- Keep real secrets in provider/hosting secret managers only. A credential appearing in a notes page or repository should be treated as exposed and rotated.
- Preserve the approved design and project scope; avoid unapproved services, features, integrations, and business claims.
- A project is not fully recoverable merely because its source repository exists. The final design pair, source ZIP, exported Project Memory, and secret-name-only Recovery Inputs are all part of the planned recovery package.
- Always archive the exact tested source version, not an older GitHub commit that predates the fix.

## 13. Project Recovery

**Purpose:** Allow a future ChatGPT chat, coding agent, or human to restore and continue CurrentCare without depending on the original conversation history.

**Recovery state (2026-11-30):** The implementation and user-reported manual integration test are complete. The V10 design and implementation source are identified. The current Project Memory is the central project context. The final recovery archive is not yet complete. The user explicitly deferred Recovery [Inputs.md](http://Inputs.md) to a later step.

### 13.1 Required final archive — exactly five items

1. **Final approved design HTML** — the original raw V10 Google Stitch HTML export, unchanged.
2. **Matching V10 design Markdown** — the complete self-contained design/implementation specification matching that exact HTML version.
3. **Complete website project ZIP** — export of the actual final, tested repository source, including required source/assets/configuration templates and excluding secrets, node_modules, build caches, and private runtime files.
4. **Exported Notion Project Memory** — export of this complete page after the final closure update.
5. **Recovery [Inputs.md](http://Inputs.md)** — to be generated later by the project-specific Backend Builder after inspecting the exact final synchronized repository. It must contain exact configuration names, where each value belongs, and blank placeholders/instructions only. Never include actual secret values.

### 13.2 Authoritative recovery sources

- **Project Memory:** this Notion page — CurrentCare Project Memory.
- **Repository:** [https://github.com/Sujay043/CurrentCare](https://github.com/Sujay043/CurrentCare)
- **Final design artifacts in repository:**
    - public/assets/aistudio/currentcare_v10_0d878b28.html
    - public/assets/aistudio/currentcare_v10_design_[13399882.md](http://13399882.md)
- **Local hero image in repository:** public/assets/aistudio/high_end_architectural_photography_of_a_bright_contemporary_residential_living_8b50bec6.png
- **Supabase schema:** supabase/sql/001_create_service_requests.sql
- **Environment-name template:** .env.example
- **Backend entry point:** server.ts
- **Backend implementation:** server/
- **Frontend implementation:** src/
- **Staged tests:** tests/

The latest GitHub main commit visible during this update is e211f826185f2cabac575b9f817496ec8e0549ef. The user reports a subsequent fix and successful manual test. The final recovery archive must be created from the post-fix tested working tree after it is synchronized to GitHub; record that newer SHA here when known.

### 13.3 Restoration sequence

1. Retrieve the final five archive items and this Project Memory export.
2. Restore or clone the exact post-fix CurrentCare repository version. Verify its commit SHA against the final archive record.
3. Install dependencies using the package manager/lockfile from the final repository. The inspected snapshot contains bun.lock; confirm the final package manager before installation.
4. Read package.json, .env.example, and Recovery [Inputs.md](http://Inputs.md) before starting the application. Do not guess environment names or production commands.
5. Configure all required private values directly in the hosting platform's secure secret manager. Do not put them in chat, Notion, source control, or ordinary project files.
6. If recreating Supabase, create the project and run supabase/sql/001_create_service_requests.sql in its SQL Editor. Inspect the existing schema first; never drop or truncate data. The script uses CREATE TABLE IF NOT EXISTS and does not repair an incompatible pre-existing table automatically.
7. Configure Cloudflare Turnstile for the exact restored preview/production hostname. Add that hostname to the widget allowlist. Use the correct public site key in browser configuration and private secret on the server.
8. Configure Resend with a valid sender and the intended business recipient. Verify the sender/domain in Resend before expecting delivery.
9. Start the application using the commands documented in the final repository and Recovery Inputs. The inspected package scripts were dev: tsx server.ts, start: node server.ts, build: vite build, preview: vite preview, and lint: tsc --noEmit; confirm these against the final commit before relying on them.
10. Re-run the full test suite using the exact command recorded by the final coding agent. The inspected package.json did not include a test script.
11. Perform a fresh synthetic end-to-end submission. Verify Turnstile, one Supabase row, one Resend business notification, no customer acknowledgement email, and no false appointment confirmation.
12. Confirm failure paths and idempotency before any real public launch.
13. Replace fictional business contact details and content before representing CurrentCare as a real operating business.

### 13.4 Exact configuration names to capture in later Recovery Inputs

The inspected .env.example contains:

- GEMINI_API_KEY
- APP_URL
- VITE_TURNSTILE_SITE_KEY
- TURNSTILE_SECRET_KEY
- SUPABASE_URL
- SUPABASE_SECRET_KEY
- RESEND_API_KEY
- RESEND_FROM_EMAIL
- RESEND_RECIPIENT_EMAIL

Recovery Inputs must re-inspect the final post-fix source and hosting configuration. If names or platform requirements changed, document the actual final names rather than blindly copying this historical list. Explain which values are public configuration and which are server-only secrets. Leave every secret value blank.

### 13.5 Security and recovery safeguards

- Never store actual API keys, tokens, passwords, database passwords, or other secret values in this page, the exported Project Memory, Recovery Inputs, project ZIP, ChatGPT, GitHub, or logs.
- If any secret was previously placed in a notes page, source control, or another exposed location, revoke/rotate it and update the secure hosting secret.
- Do not include real customer submissions in test fixtures or recovery files.
- Do not enable repository Project Memory unless the user explicitly requests it.
- Preserve the original V10 design artifacts unchanged.
- Keep the one-table Supabase architecture and exactly three integrations unless the user explicitly changes scope.
- Do not add customer accounts, dashboards, payments, online booking, Calendly, or unrelated integrations during restoration.
- After each important archive/update operation, read back or inspect the saved artifact and report whether it is saved and verified.

**Deferred action:** Generate Recovery [Inputs.md](http://Inputs.md) later, after the final tested repository version has been synchronized and inspected. This Project Memory update does not create that file or claim that the five-item archive is already complete.