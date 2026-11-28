# Threat Model

## Scope and Confidence

This assessment covers the checked-in/source files, npm manifests and lockfile, Prisma schema and seed scripts, environment examples, README, and generated frontend configuration currently present in the workspace. No deployment manifests, CI pipeline, production environment file, running PostgreSQL instance, or Git repository/history were available. Deployment controls and whether nullable provider-token fields contain values therefore require verification. No actual credential values are reproduced here.

## Assets

| Asset | Location / representation | Security interest |
|---|---|---|
| User identity and credentials | `User.email`, `User.passwordHash` in `backend/prisma/schema.prisma` | Account confidentiality and integrity; prevent account takeover |
| JWT bearer tokens | Issued in `backend/src/services/authService.ts`; stored by the browser in `frontend/src/context/AuthContext.tsx` | Authenticated access and role claims until expiry |
| Social provider credentials | Nullable `SocialAccount.accessToken` and `refreshToken` fields in `backend/prisma/schema.prisma` | Third-party account access; currently no OAuth/token ingestion path found |
| Analytics and social content | `Post`, `PostMetric`, `AudienceMetric`, and account records in Prisma | Confidentiality, integrity, availability, and customer privacy |
| Database credentials and signing/encryption keys | `DATABASE_URL`, `JWT_SECRET`, `ENCRYPTION_KEY` expected in backend environment | Database access, token signing, and token encryption capability |
| Authorization state | `Role` enum and role claim on JWT | Restrict privileged operations, presently the seed route |
| Build/runtime supply chain | `package-lock.json`, npm dependencies, Vite build, Prisma client | Integrity and availability of application code and deployed artifacts |

## Actors

- Unauthenticated Internet/client user reaching the API if it is network-exposed.
- Registered user with a valid bearer JWT; self-registration assigns `VIEWER`.
- A user possessing a seeded `ADMIN` account and its fixed bootstrap credential, if the CLI seed is run against a reachable database.
- Operator/developer with access to the runtime environment, database, source repository, or logs.
- Third-party package publisher or compromised dependency, through the npm dependency/build chain.
- Browser script executing in the application origin, including a hypothetical script injection; no such injection sink was found in reviewed React source.

## Trust Boundaries and Data Flows

1. **Browser to API:** React makes Axios requests to the configured API URL. The bearer JWT is read from `localStorage` and sent in the `Authorization` header. The API validates the token before protected routes. CORS controls browser cross-origin response access; it is not authentication.
2. **Public auth to identity store:** Public register/login requests pass Zod validation, then Prisma reads/writes PostgreSQL. Passwords are bcrypt-hashed with cost 12 before storage; successful login returns a signed JWT.
3. **API to PostgreSQL:** Prisma queries user-owned social accounts and related analytics. Account/post service responses include full Prisma records (including related account fields on posts), not explicit public DTOs.
4. **Operator/CLI to database:** `npm run db:seed` runs `backend/prisma/seed.ts` and invokes the demo seed service. This path is separate from the production check on the HTTP seed controller.
5. **Build to external services:** npm dependencies are resolved from the registry according to `package-lock.json`. The frontend HTML loads DM Sans and Manrope from Google Fonts. No social-platform API call, OAuth callback, webhook, upload, or external media fetch path was found in the current source.

## Entry Points

- Public: `GET /api/health`, `POST /api/auth/register`, `POST /api/auth/login`.
- Bearer-authenticated: `GET /api/auth/me`, `GET /api/accounts`, `GET /api/analytics/overview`, `GET /api/posts`.
- Bearer-authenticated and `ADMIN`-authorized: `POST /api/seed`; controller returns 404 when `NODE_ENV` is `production`.
- CLI/operator entry: `npm run db:seed`.
- Browser entry: login/register form, protected React routes, `localStorage`-backed session, API base URL from `VITE_API_URL`.
- No file upload, webhook, password-reset, OAuth, or application-admin-management endpoint is present.

## Existing Mitigations

- Registration/login and supported query parameters are validated with Zod; invalid Zod requests return HTTP 400.
- Passwords are stored as bcrypt hashes using a work factor of 12; login uses bcrypt comparison and a generic invalid-credentials response.
- New self-registered users receive `VIEWER`; role-gated authorization is applied to the seed endpoint.
- Protected routes verify signed bearer JWTs and account/analytics/post queries scope records to the authenticated user ID.
- JWT lifetime defaults to one day; `JWT_SECRET` must be at least 32 characters.
- Express JSON body parsing is capped at 1 MB; `x-powered-by` is disabled; CORS origins come from configuration.
- Generic 500 response text is returned to clients; development secrets in `.env` files are ignored by `.gitignore`.
- Prisma is used for database access; no raw SQL execution was found in reviewed source.
- The HTTP demo seed route is hidden in production mode.

## Threats and Scenarios

### TM-1: Seeded administrator account takeover

**Category:** Confirmed vulnerability, conditional on running the CLI seed against a production database where the seeded account is newly created and reachable.  
**Severity:** High under that condition.  
**Likelihood:** Low to medium; requires a production seed operation and the account to be newly created, but the credential is fixed in source and printed by the seed script.  
**Evidence:** `backend/src/services/seedService.ts` creates an `ADMIN` using a fixed password when the email is absent; `backend/prisma/seed.ts` invokes the service without checking `NODE_ENV` and prints the bootstrap sign-in details. `README.md` also documents the development sign-in. The HTTP seed controller's production guard does not protect the CLI path.  
**Attack scenario:** An operator runs the seed command against a production database; an external party who knows the repository's fixed bootstrap credential signs in as the new administrator.  
**Impact:** Administrative access available in this application (currently the seed operation) and access to that account's analytics; broader impact depends on later admin capabilities and deployment exposure.  
**Existing mitigation:** README labels the account development-only and says to change it; the HTTP seed route is disabled in production.  
**Missing mitigation:** No production guard or one-time secret provisioning exists in the CLI seed path.  
**Affected location:** `backend/src/services/seedService.ts`, `backend/prisma/seed.ts`, `README.md`.  
**Recommended fix:** Do not create privileged accounts with fixed credentials in a general seed. Refuse CLI seeding in production; provision an administrator through a one-time operator-controlled flow with a unique secret and forced rotation.

### TM-2: Social-provider credentials returned in authenticated API data

**Category:** Security weakness; exposure is conditional on provider-token columns being populated.  
**Severity:** High if usable provider tokens are stored; otherwise not currently exploitable through the observed flow.  
**Likelihood:** Low in the current source-only application because no OAuth/token ingestion path was found; verify database contents and deployed writers.  
**Evidence:** `SocialAccount` defines nullable `accessToken` and `refreshToken` fields. `listAccounts` returns complete social-account records. `listPosts` includes the complete related `socialAccount`; its controller serializes those results.  
**Attack scenario:** A user with access to their own account/post endpoint receives tokens belonging to their connected account; a compromised user account or browser can then reuse those provider credentials.  
**Impact:** Unauthorized actions against the connected social account, potentially beyond dashboard read access, depending on provider token scopes.  
**Existing mitigation:** Queries constrain accounts to the current user's `userId`; token fields are nullable and no current OAuth path was located.  
**Missing mitigation:** Explicit response DTOs do not omit token fields; no encryption is applied to these columns by the current data path.  
**Affected location:** `backend/prisma/schema.prisma`, `backend/src/services/accountService.ts`, `backend/src/services/postService.ts`, `backend/src/controllers/accountsController.ts`, `backend/src/controllers/postsController.ts`.  
**Recommended fix:** Return allow-listed DTOs that never serialize provider-token fields; encrypt tokens before persistence and verify deployed records and any external writers.

### TM-3: Browser script theft of bearer token

**Category:** Security weakness / potential risk; no current exploitable XSS sink was identified.  
**Severity:** High if same-origin script execution occurs; otherwise no confirmed XSS vulnerability.  
**Likelihood:** Low based on reviewed source; rises with future unsafe HTML or compromised third-party scripts.  
**Evidence:** `AuthContext.tsx` stores JWTs in `localStorage`; the Axios request interceptor reads and attaches them. React source search found no `dangerouslySetInnerHTML`, direct `innerHTML`, or `eval` usage.  
**Attack scenario:** If an attacker gains script execution in the dashboard origin, their script reads the stored bearer token and sends it off-origin; the token remains valid until expiry.  
**Impact:** API access as the affected user for the remaining token lifetime.  
**Existing mitigation:** React escapes ordinary rendered text by default; reviewed source has no direct HTML injection sink.  
**Missing mitigation:** No CSP or other app-level browser security-header configuration is present; localStorage is script-readable.  
**Affected location:** `frontend/src/context/AuthContext.tsx`, `frontend/src/services/api.ts`, `backend/src/app.ts`, `frontend/index.html`.  
**Recommended fix:** Prefer a hardened `HttpOnly`, `Secure`, `SameSite` session cookie with CSRF protections appropriate to that design; deploy a restrictive CSP and security headers, and avoid unsafe HTML rendering.

### TM-4: Stolen JWT remains usable after local logout or role change

**Category:** Security weakness.  
**Severity:** Medium.  
**Likelihood:** Medium if a token is copied or a privileged role is changed while a token is active.  
**Evidence:** Logout only removes browser localStorage; JWT verification checks signature/expiry and middleware uses the role claim without reloading current user state. No revocation, refresh, or denylist path was found; default expiry is one day.  
**Attack scenario:** A copied JWT is replayed after the user clicks logout, or an old token retains a previously granted role until expiry.  
**Impact:** Continued access to routes and claims available to the token holder.  
**Existing mitigation:** Signed JWT verification and a finite default expiry.  
**Missing mitigation:** Server-side revocation/session state and current-role revalidation.  
**Affected location:** `frontend/src/context/AuthContext.tsx`, `backend/src/utils/jwt.ts`, `backend/src/middleware/auth.ts`, `backend/src/config/env.ts`.  
**Recommended fix:** Use revocable sessions or short-lived access tokens with refresh-token rotation; revalidate role/user status for privileged actions and define revocation behavior.

### TM-5: Resource exhaustion through unbounded analytics time range

**Category:** Missing control.  
**Severity:** Medium; impact depends on data volume and hosting capacity.  
**Likelihood:** Medium for an exposed authenticated API if users can accumulate large histories.  
**Evidence:** Analytics accepts arbitrary parseable `from` and `to` dates, only rejects `from > to`, and service queries matching posts/metrics without a result cap. Posts listing separately limits responses to 100.  
**Attack scenario:** An authenticated user requests a very broad history repeatedly, forcing large database reads and in-memory aggregation.  
**Impact:** Slow queries, increased database/application load, and possible service degradation.  
**Existing mitigation:** Endpoint requires a bearer token; indexes exist on published dates/account IDs; JSON request body size is capped.  
**Missing mitigation:** Maximum timeframe, aggregate-level pagination/limits, rate limiting, or workload budget.  
**Affected location:** `backend/src/controllers/analyticsController.ts`, `backend/src/services/analyticsService.ts`, `backend/prisma/schema.prisma`.  
**Recommended fix:** Enforce a maximum date span, use bounded/database-side aggregation where appropriate, and add per-user rate and query-cost limits.

### TM-6: Credential stuffing against public authentication endpoints

**Category:** Missing control.  
**Severity:** Medium.  
**Likelihood:** Medium if API is Internet-reachable; deployment exposure is unknown.  
**Evidence:** Register and login are public and no rate-limit, lockout, CAPTCHA, or abuse-control middleware is mounted. Login uses bcrypt cost 12 and generic invalid-credential text.  
**Attack scenario:** Automated clients repeatedly submit password guesses or create accounts, consuming bcrypt/database resources and attempting reused passwords.  
**Impact:** Account takeover through password reuse, resource consumption, or registration abuse.  
**Existing mitigation:** Password input is length-validated; bcrypt hashing; generic login error; new users receive only `VIEWER`.  
**Missing mitigation:** Per-IP/account throttling, abuse monitoring, and login alerting.  
**Affected location:** `backend/src/app.ts`, `backend/src/routes/authRoutes.ts`, `backend/src/controllers/authController.ts`, `backend/src/services/authService.ts`.  
**Recommended fix:** Add distributed rate limits and abuse detection, and establish account recovery and suspicious-login controls before production.

### TM-7: Dependency vulnerability or supply-chain compromise

**Category:** Potential risk requiring verification.  
**Severity:** High for applicable high advisories; exploitability depends on the affected package path and runtime.  
**Likelihood:** Unknown.  
**Evidence:** A read-only `npm audit --omit=dev` run in this workspace reported five advisories in the installed dependency graph, including high advisories involving `deepmerge-ts` through Prisma configuration and moderate React Router advisories. No dependency changes or exploitability test were performed.  
**Attack scenario:** A vulnerable reachable dependency is exploited through an applicable code path, or a compromised package affects the build/runtime.  
**Impact:** Depends on advisory and reachable path; may include denial of service, application behavior compromise, or data exposure.  
**Existing mitigation:** `package-lock.json` pins resolved versions.  
**Missing mitigation:** No automated audit/SCA policy or documented dependency update process was found.  
**Affected location:** `package.json`, `backend/package.json`, `frontend/package.json`, `package-lock.json`.  
**Recommended fix:** Review the current audit advisories against resolved versions and runtime reachability; update within compatibility constraints, run tests, and automate recurring lockfile scans.

### TM-8: Production transport, database, and edge configuration is unknown

**Category:** Potential risk requiring verification, not a confirmed vulnerability.  
**Severity:** High if sensitive traffic or database connections are exposed without transport/access controls.  
**Likelihood:** Unknown because deployment configuration is absent.  
**Evidence:** The repository has no deployment manifest, reverse-proxy configuration, container setup, TLS configuration, or production environment file. API server listens using Node's `listen`; example URLs are local-development values.  
**Attack scenario:** A production operator exposes the API/database without HTTPS, restrictive network rules, or secure secret provisioning.  
**Impact:** Traffic interception, unauthorized database access, or secret compromise, depending on deployment.  
**Existing mitigation:** README advises HTTPS, strict CORS, durable JWT secrets, and database backups; `.env` files are ignored.  
**Missing mitigation:** No repository evidence that these deployment controls are enforced.  
**Affected location:** `backend/src/server.ts`, `backend/.env.example`, `README.md`; deployment is not represented in the workspace.  
**Recommended fix:** Verify TLS, database TLS/network allowlists, secret-manager provisioning, backup/restore tests, and edge security headers in the actual deployment.

## Other Reviewed Surfaces

- Prisma query construction is used; no raw SQL path was found.
- No file upload, webhook, social OAuth callback, password-reset, or provider API client path was found.
- React-rendered content uses ordinary JSX; source search found no unsafe HTML API.
- The API uses bearer headers rather than cookie-backed authentication; classic ambient-cookie CSRF is not established by the current flow. CORS is configured with credentials, but no cookie is set or consumed by this application.
- `ENCRYPTION_KEY` and AES-256-GCM helpers exist, but the helper has no call sites; it does not protect current database writes.
