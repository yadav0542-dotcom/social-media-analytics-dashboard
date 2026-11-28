# Security Checklist

Project-specific status reflects source/configuration inspected in this workspace, not a production certification. `[x]` means the control is present in the reviewed code; `[ ]` means missing, partial, or needs verification. A checked item is not a claim that deployment controls are effective.

## Findings Format

### C-1: Fixed bootstrap admin secret in the seed workflow

**Category:** Confirmed vulnerability if CLI seeding creates the account in production; otherwise a security weakness with a known fixed credential.  
**Severity:** High under that condition.  
**Evidence:** `backend/src/services/seedService.ts` creates a privileged account with a fixed password; `backend/prisma/seed.ts` runs without an environment guard and logs the bootstrap sign-in; `README.md` documents local seed sign-in.  
**Risk:** A party knowing the repository-defined credential can access a newly seeded admin account if the production seed is run and the API is reachable. Logs can retain the credential.  
**Affected location:** `backend/src/services/seedService.ts`, `backend/prisma/seed.ts`, `README.md`.  
**Why it matters:** The value is reusable across installations and is exposed in source, docs, and command output. The HTTP seed route’s production check does not protect CLI execution.  
**Recommended fix:** Remove fixed credentials and credential logging; refuse seeding in production; create admin through unique, one-time operator provisioning and rotate any already-seeded account.

### C-2: Social account token fields can escape in API responses

**Category:** Security weakness; potential risk requiring verification because no current OAuth/token writer was found.  
**Severity:** High if valid provider tokens are persisted.  
**Evidence:** `SocialAccount` has nullable `accessToken` and `refreshToken`; account service returns full account records and post service includes full related account records.  
**Risk:** Authenticated callers may receive provider credentials belonging to their own account.  
**Affected location:** `backend/prisma/schema.prisma`, `backend/src/services/accountService.ts`, `backend/src/services/postService.ts`.  
**Why it matters:** Provider tokens may grant write or refresh capability beyond this read-only dashboard API.  
**Recommended fix:** Use explicit response DTOs/projections that omit secret fields, inspect deployed database contents and external writers, and encrypt tokens before enabling token storage.

### C-3: Browser bearer token is readable from localStorage

**Category:** Security weakness; no current source XSS vulnerability was identified.  
**Severity:** High if script execution occurs in the application origin.  
**Evidence:** `frontend/src/context/AuthContext.tsx` persists the JWT in localStorage; `frontend/src/services/api.ts` reads it for Authorization headers.  
**Risk:** Same-origin injected or compromised JavaScript can steal and replay the token until expiry.  
**Affected location:** `frontend/src/context/AuthContext.tsx`, `frontend/src/services/api.ts`.  
**Why it matters:** JavaScript-readable storage does not isolate bearer credentials from script execution.  
**Recommended fix:** Consider hardened `HttpOnly`, `Secure`, `SameSite` cookies/session with matching CSRF controls; deploy CSP and preserve safe rendering practices.

### C-4: JWT logout and role claims are not revocable server-side

**Category:** Security weakness.  
**Severity:** Medium.  
**Evidence:** Logout clears only browser storage; middleware verifies signature and consumes role claim; default JWT expiry is one day; no revocation/session endpoint or user-state lookup was found.  
**Risk:** A copied token remains valid after logout and can retain old privilege until expiration.  
**Affected location:** `frontend/src/context/AuthContext.tsx`, `backend/src/utils/jwt.ts`, `backend/src/middleware/auth.ts`, `backend/src/config/env.ts`.  
**Why it matters:** Deleting a browser copy does not invalidate copies elsewhere.  
**Recommended fix:** Implement revocable sessions or short-lived access tokens with rotating refresh tokens, and revalidate authorization state for privileged requests.

### C-5: Analytics accepts an unbounded date range

**Category:** Missing control.  
**Severity:** Medium; deployment/data-volume dependent.  
**Evidence:** Analytics validates parseable dates and ordering but has no maximum span; service loads matching records for in-memory aggregation.  
**Risk:** Repeated broad requests can cause expensive database work and degrade availability.  
**Affected location:** `backend/src/controllers/analyticsController.ts`, `backend/src/services/analyticsService.ts`.  
**Why it matters:** Authentication alone does not bound query cost.  
**Recommended fix:** Enforce maximum date span, add query-cost limits and per-user throttling, and aggregate efficiently for large datasets.

### C-6: Authentication routes have no rate or abuse controls

**Category:** Missing control.  
**Severity:** Medium.  
**Evidence:** Public register/login routes are mounted with no rate-limit middleware in `backend/src/app.ts`; bcrypt work factor is 12.  
**Risk:** Credential stuffing, account creation abuse, and resource exhaustion if API is exposed.  
**Affected location:** `backend/src/app.ts`, `backend/src/routes/authRoutes.ts`, `backend/src/controllers/authController.ts`.  
**Why it matters:** The current validation limits input shape but not request frequency.  
**Recommended fix:** Add distributed rate limits, abuse monitoring, and account protection controls; verify upstream rate limits if supplied by hosting.

### C-7: Dependency audit reports advisories

**Category:** Potential risk requiring verification.  
**Severity:** High/moderate as reported by the audit; exploitability is not established by this source review.  
**Evidence:** Read-only `npm audit --omit=dev` reported five advisories in the installed dependency tree, including high advisories through Prisma configuration dependency `deepmerge-ts` and moderate advisories in React Router.  
**Risk:** Applicable vulnerable dependency paths may expose denial-of-service or other advisory-specific behavior.  
**Affected location:** `package-lock.json`, `backend/package.json`, `frontend/package.json`.  
**Why it matters:** Manifest ranges do not prove a resolved version is safe; installed resolved packages need advisory-by-advisory review.  
**Recommended fix:** Review current advisory metadata and resolved versions, update compatible packages, run regression builds/tests, and add automated recurring SCA.

### C-8: Production infrastructure protections are unverified

**Category:** Potential risk requiring verification, not a confirmed vulnerability.  
**Severity:** High if production lacks transport, network, or secret controls.  
**Evidence:** No deployment manifests, TLS/proxy config, production environment, database policy, CI, or infrastructure-as-code is present in this workspace.  
**Risk:** Actual deployment might expose traffic, database, or secrets if external controls are absent.  
**Affected location:** Deployment is not represented; relevant app config is in `backend/src/server.ts`, `backend/src/app.ts`, and env examples.  
**Why it matters:** Source does not prove production controls exist or are enforced.  
**Recommended fix:** Verify HTTPS, database TLS/network allowlists, secure secret provisioning, edge headers, backup restoration, and monitoring in the deployed environment.

## Checklist by Control Area

### Authentication

- [x] Registration validates name/email/password and assigns `VIEWER`.
- [x] Password hashes use bcrypt cost 12; login compares with bcrypt.
- [x] Login failure response is generic for unknown user and incorrect password.
- [ ] Add rate limiting, credential-stuffing detection, and account abuse controls (C-6).
- [ ] Add account recovery and verified email flow before production; neither is implemented.
- [ ] Remove/rework fixed administrator bootstrap credential (C-1).

### Authorization / RBAC

- [x] JWT middleware checks the bearer signature and expiration.
- [x] New self-registered users cannot choose an elevated role.
- [x] Seed HTTP route has ADMIN authorization; protected data queries scope to caller’s account IDs/user ID.
- [ ] Revalidate user status and current role for privileged actions; role comes from token claims (C-4).
- [ ] Define and test ANALYST/VIEWER capability matrix; no such role-specific policy is currently applied to read endpoints.
- [ ] Test object-level access isolation across users, including account/post cursor edge cases.

### Session / Token Security

- [x] JWT has a configured finite lifetime (default one day).
- [ ] Replace or risk-assess JavaScript-readable localStorage token storage (C-3).
- [ ] Implement server-side revocation/logout invalidation or short-lived access/rotating refresh token strategy (C-4).
- [ ] Define signing-key rotation and incident invalidation procedure.
- [ ] Verify production JWT secret is unique, high entropy, and not a placeholder.

### Input Validation and Injection

- [x] Zod validates auth bodies and posts/analytics query parameters.
- [x] Invalid Zod inputs return HTTP 400.
- [x] JSON parser has a 1 MB limit.
- [x] Prisma query API is used; no raw SQL path was found.
- [ ] Bound analytics date span and result/work budgets (C-5).
- [ ] Test malformed dates, oversized strings, repeated query parameters, invalid cursors, and Prisma errors.
- [ ] Keep any future raw SQL parameterized and review ORM-generated query plans.

### XSS / CSRF

- [x] React JSX text rendering is used; no explicit unsafe HTML sink was found in source search.
- [x] Current bearer token is sent in Authorization header rather than an automatically attached cookie; classic cookie CSRF is not established by current implementation.
- [ ] Add a restrictive CSP and verify response security headers; no app-level CSP/Helmet setup is present.
- [ ] Address localStorage token exposure with session design appropriate to the threat model (C-3).
- [ ] If cookies are introduced, add CSRF defenses and test origin/samesite behavior.

### API Security and Rate Limiting / Abuse

- [x] Protected routes enforce bearer authentication server-side.
- [x] Account, analytics, and post query paths are scoped to the authenticated user.
- [x] Posts endpoint limit is bounded to 1–100.
- [ ] Add per-IP/per-user rate limits and abuse monitoring, especially on auth routes (C-6).
- [ ] Add maximum analytics timeframe and bounded result processing (C-5).
- [ ] Decide whether public health endpoint details are appropriate; it currently reveals only status/time.
- [ ] Add API versioning, operational timeouts, and request/trace limits as deployment needs dictate.

### File Uploads

- [x] No upload endpoint or file-processing path exists in reviewed source.
- [ ] If uploads are added, define file-type/size limits, content inspection, malware scanning, storage isolation, and authorization before implementation.

### Database Security and Storage

- [x] Prisma schema uses relational ownership and cascading foreign keys; query paths use Prisma.
- [x] Password field is named/stored as a hash, not plaintext in the auth service path.
- [ ] Verify least-privilege PostgreSQL account, TLS, network allowlists, backups, and at-rest encryption in deployment.
- [ ] Exclude provider tokens from account/post API output (C-2).
- [ ] Encrypt provider tokens at persistence boundaries before OAuth storage is introduced; current encryption helper is unused.
- [ ] Bound analytics work for large account histories (C-5).

### Secrets and Encryption

- [x] `.gitignore` excludes `.env` files and permits `.env.example`.
- [x] Backend env parser requires database URL and a JWT secret of at least 32 characters.
- [ ] Remove seed credential from source, README, and command output; use secure one-time provisioning (C-1).
- [ ] Validate high-entropy non-placeholder JWT secret in production and establish rotation (C-8).
- [ ] Add `ENCRYPTION_KEY` to validated configuration when encryption is enabled; helper currently has no callers.
- [ ] Verify no actual secrets are present in repository history, CI artifacts, deployed logs, or production database. Git history was unavailable in this assessment.
- [ ] Never place credentials in `VITE_*` variables; frontend build values are public.

### CORS and Network

- [x] CORS origins are configured from `CORS_ORIGIN`; default is local development origin.
- [x] `x-powered-by` is disabled.
- [ ] Verify exact production origins and credentials behavior. CORS is not authentication.
- [ ] Verify TLS, reverse proxy, API exposure/binding, database network policy, and proxy trust in actual deployment (C-8).
- [ ] Add/verify HSTS, CSP, frame restriction, and content-type protections at app or edge.

### Dependencies and Third-Party Services

- [x] npm lockfile pins resolved package versions.
- [ ] Review the five advisories reported by `npm audit --omit=dev` against resolved versions and reachable paths (C-7).
- [ ] Add automated dependency scanning, update cadence, and tested remediation policy.
- [ ] Review Google Fonts third-party request/privacy implications or self-host if required by policy.
- [x] YouTube/Instagram code currently normalizes supplied data; no provider API/OAuth integration is active in reviewed source.

### Logging, Monitoring, and Error Handling

- [x] 500-level API response is generic to the client.
- [ ] Remove bootstrap credential from seed stdout (C-1).
- [ ] Redact sensitive data from errors/logs and establish structured logging/access controls; error handler logs the full error object.
- [ ] Add auth, authorization failure, rate-limit, database, and administrative audit monitoring.
- [ ] Define alerting and retention periods for operational/security logs.

### Admin Security

- [x] Self-registration cannot assign ADMIN.
- [x] HTTP seed endpoint requires ADMIN and returns 404 in production mode.
- [ ] Guard CLI seed against production and remove fixed credentials (C-1).
- [ ] Add a secure admin provisioning process, MFA/stronger assurance, and audit trail before introducing production admin features.
- [ ] Confirm role updates invalidate/re-evaluate existing JWTs (C-4).

### Deployment / Infrastructure

- [ ] Verify production HTTPS, secure proxy headers, network segmentation, secret manager, least-privilege DB role, and environment separation (C-8).
- [ ] Ensure development seed and demo credentials cannot reach production.
- [ ] Define container/runtime non-root policy and patch cadence if containers are added; no container configuration was found.
- [ ] Add CI build, test, dependency scan, and secret scan; no CI configuration was found.
- [ ] Document rollback and incident response.

### Data Privacy and Retention

- [ ] Classify account identifiers, social content, audience metrics, and provider tokens; define access/retention/deletion requirements.
- [ ] Verify tenant isolation with tests and production data-access audits.
- [ ] Ensure provider scopes are least privilege and tokens can be revoked if OAuth is implemented.
- [ ] Avoid returning/store exposure of tokens and limit personally identifiable data in logs and analytics.

### Error Handling

- [x] Zod errors are converted to 400; 500 client response is generic.
- [ ] Review error status forwarding and ensure database/internal errors never leak sensitive details to clients.
- [ ] Redact errors before logging and add request correlation without recording credentials.

### Backup / Recovery

- [ ] Configure encrypted PostgreSQL backups, retention, access restrictions, and restore drills outside this repository.
- [ ] Test restoring database and encryption keys together if provider-token encryption is adopted.
- [ ] Define recovery objectives and verify seed/demo data cannot overwrite production account state unexpectedly.

## Assessment Boundary

This checklist is a source-based assessment, not a penetration test or production certification. Items depending on deployed infrastructure, live database contents, Git history, or actual runtime exposure must be verified in those environments. No application code or configuration was changed as part of this review.
