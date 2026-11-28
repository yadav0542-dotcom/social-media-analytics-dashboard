# Secrets Assessment

## Scope

Reviewed source, package manifests/lockfile, environment examples, `.gitignore`, and current project files. No live `.env` file, deployment secret configuration, or Git repository/history was available. No actual credential, key, token, or password value is reproduced in this document. The demo seed contains a fixed credential; this document describes it without quoting it.

## Where Secrets Are Expected

| Secret/data | Expected location | Current use / status |
|---|---|---|
| PostgreSQL connection URL and credentials | `backend/.env` as `DATABASE_URL` | Required by Prisma schema and backend env validation. Example uses local development values, not a production credential. |
| JWT signing secret | `backend/.env` as `JWT_SECRET` | Required at startup; minimum length is checked. Must be high-entropy and privately provisioned. |
| Application encryption key | `backend/.env` as `ENCRYPTION_KEY` | AES-256-GCM helper expects a 32-byte hex key when called. It is absent from the parsed env schema and helper currently has no call sites. |
| User passwords | Submitted to public auth API; persisted as `User.passwordHash` | Bcrypt hash with work factor 12; plaintext is not intentionally stored. |
| Social OAuth access/refresh tokens | `SocialAccount.accessToken` / `refreshToken` in PostgreSQL | Nullable schema fields; no OAuth/token ingestion code was found. If populated by another path, current APIs may return them and current persistence path has no encryption call. |
| Frontend API base URL | `frontend/.env` as `VITE_API_URL` | Public client configuration, not a secret. Vite client environment values are bundled into browser code. Do not put credentials in `VITE_*` variables. |
| Bootstrap admin credential | Hard-coded in `backend/src/services/seedService.ts` | Fixed development credential used if the seeded admin does not exist; also printed by `backend/prisma/seed.ts` and documented in README. Never treat as a deployable secret. |

## Environment and Configuration Handling

- `backend/src/config/env.ts` loads dotenv and validates `NODE_ENV`, `PORT`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and `CORS_ORIGIN` at module startup.
- `JWT_SECRET` validation requires at least 32 characters but does not establish entropy, reject a known placeholder, or rotate keys.
- `ENCRYPTION_KEY` is not part of the Zod env schema; validation happens lazily inside `backend/src/utils/encryption.ts` if a helper is invoked.
- `.gitignore` excludes `.env` and `.env.*` while explicitly allowing `.env.example`; both checked-in examples contain placeholders/local development settings.
- No production secret-manager, deployment environment, CI secret, or key-rotation configuration is present to inspect.

## Actual Findings

### S-1: Fixed bootstrap administrator credential is in source and operational output

**Category:** Security weakness; confirmed risky implementation. It becomes a **confirmed vulnerability** if the CLI seed is run against production and creates the administrator account.  
**Severity:** High under that condition.  
**Evidence:** `backend/src/services/seedService.ts` creates a privileged user with a fixed password when absent. `backend/prisma/seed.ts` invokes the seeder without checking `NODE_ENV` and prints bootstrap sign-in information. `README.md` also documents the development sign-in. The HTTP seed controller's production check does not guard the CLI command.  
**Risk:** A party who knows the fixed bootstrap credential can take over the newly seeded administrator account if the seed is run in a reachable production environment; stdout/log collection can also retain the credential.  
**Affected location:** `backend/src/services/seedService.ts`, `backend/prisma/seed.ts`, `README.md`.  
**Why it matters:** The value is constant across deployments and can be recovered from source/documentation; logging expands exposure to CI/terminal logs.  
**Recommended fix:** Remove fixed credentials from seeding, refuse production seeding, provision administrators through a one-time operator-controlled process, and avoid printing credentials. Rotate any instance where the seed has already run.

### S-2: Nullable provider tokens are part of normal API response objects

**Category:** Security weakness; **potential risk requiring verification** because no current token-write/OAuth flow was found.  
**Severity:** High if valid provider tokens are stored.  
**Evidence:** Schema token columns are nullable. Account service returns complete account records; post service includes the complete related account. There is no response DTO projection excluding token columns.  
**Risk:** A caller authenticated as the owning user may receive their stored access and refresh tokens in account/post responses.  
**Affected location:** `backend/prisma/schema.prisma`, `backend/src/services/accountService.ts`, `backend/src/services/postService.ts`.  
**Why it matters:** Provider tokens can grant access beyond the dashboard and may be long-lived or refreshable.  
**Recommended fix:** Use explicit allow-listed response projections that omit secrets; check deployed data and any external data writers; encrypt tokens at rest before introducing OAuth storage.

### S-3: Browser JWT is stored in JavaScript-readable localStorage

**Category:** Security weakness. No XSS vulnerability was identified in the reviewed UI source.  
**Severity:** High if same-origin script execution occurs.  
**Evidence:** `frontend/src/context/AuthContext.tsx` stores and reads the JWT in localStorage; `frontend/src/services/api.ts` attaches it to requests.  
**Risk:** An injected or compromised script can read and exfiltrate an active bearer token.  
**Affected location:** `frontend/src/context/AuthContext.tsx`, `frontend/src/services/api.ts`.  
**Why it matters:** The browser storage choice makes the token accessible to any script executing in the origin.  
**Recommended fix:** Evaluate a hardened `HttpOnly`, `Secure`, `SameSite` cookie/session architecture with corresponding CSRF protections; add CSP and maintain safe rendering practices.

### S-4: Logout and role changes do not revoke issued JWTs

**Category:** Security weakness.  
**Severity:** Medium.  
**Evidence:** Frontend logout only removes localStorage entries. JWT middleware verifies signature/expiry and uses claims; it does not check current user status/role or a revocation store. Default token lifetime is one day.  
**Risk:** A copied token remains usable until expiration, and a previously signed role claim remains effective while valid.  
**Affected location:** `frontend/src/context/AuthContext.tsx`, `backend/src/utils/jwt.ts`, `backend/src/middleware/auth.ts`, `backend/src/config/env.ts`.  
**Why it matters:** Client-side removal is not server-side invalidation.  
**Recommended fix:** Adopt revocable server-side sessions or short-lived access tokens and rotating refresh tokens; revalidate current role for privileged operations.

### S-5: Encryption helper is disconnected from persistence and key validation is lazy

**Category:** Missing control / potential risk.  
**Severity:** High if provider credentials are stored without an independent database encryption control.  
**Evidence:** `backend/src/utils/encryption.ts` implements AES-256-GCM and checks key format only when called; source search found no callers. `SocialAccount` token columns are ordinary strings, and `ENCRYPTION_KEY` is not parsed by `backend/src/config/env.ts`.  
**Risk:** The helper currently does not encrypt stored tokens; missing/malformed key configuration may not be detected at startup.  
**Affected location:** `backend/src/utils/encryption.ts`, `backend/src/config/env.ts`, `backend/prisma/schema.prisma`.  
**Why it matters:** The existence of an encryption utility does not provide protection unless every relevant write/read path uses it and key lifecycle is controlled.  
**Recommended fix:** Integrate authenticated encryption in the token persistence boundary, validate required key configuration at startup when enabled, use managed key storage/rotation, and verify database-level encryption separately.

### S-6: Environment secret provisioning is not verifiable; JWT validation is length-only

**Category:** Potential risk requiring verification.  
**Severity:** High if a weak, example, or shared JWT secret is deployed.  
**Evidence:** `backend/src/config/env.ts` only checks that `JWT_SECRET` has 32 or more characters. `backend/.env.example` contains a non-secret placeholder. No production env/secret-manager configuration is in the workspace.  
**Risk:** A predictable/shared signing secret permits forged tokens if an operator deploys a weak value; the checked-in placeholder itself is not evidence that it is deployed.  
**Affected location:** `backend/src/config/env.ts`, `backend/.env.example`; deployment configuration absent.  
**Why it matters:** Length alone does not prove randomness or uniqueness, and no deployment source was available to confirm actual provisioning.  
**Recommended fix:** Generate a unique cryptographically random secret, provision through a secret manager, reject placeholders in production, document safe rotation, and audit deployed configuration without printing values.

## Exposure Channels and Required Operations

### Client-side exposure

- `VITE_API_URL` is intentionally public browser config; it must never contain credentials.
- The JWT is intentionally sent as an Authorization bearer header but stored in localStorage; XSS or a compromised browser extension can access it.
- No frontend provider OAuth secret is present. Do not add server credentials to Vite `VITE_*` variables.

### Git and history exposure

- `.gitignore` excludes `.env` and `.env.*`, while retaining `.env.example`.
- No Git repository/history was available; historical commits, remotes, deleted files, and ignored-file tracking could not be checked.
- The fixed seed credential is in application source, which is a source/documentation exposure regardless of `.env` ignore rules.
- Before publishing/deploying, scan full repository history and CI artifacts for environment files and credentials; revoke any actual secret found rather than only deleting it.

### Logging and errors

- `backend/prisma/seed.ts` prints the fixed bootstrap sign-in details to stdout after seeding. Treat console/CI logs as a credential exposure path; remove the output and rotate any account created this way.
- `backend/src/middleware/errorHandler.ts` returns generic text for 500-level failures but calls `console.error(error)`, so full error objects may appear in server logs. No explicit redaction/structured logging policy is configured.
- No JWT or provider tokens are intentionally logged by the request middleware in the reviewed source.

### Rotation requirements

- Rotate the JWT signing key through a planned key transition; changing it immediately invalidates all currently signed tokens. Define expiry/revocation and incident procedures.
- Revoke/rotate the bootstrap admin credential wherever seeded; remove the fixed value from the seed path and its stdout output.
- If provider tokens exist in deployed databases, revoke them at the platform, replace any leaked values, encrypt new values at rest, and ensure API DTOs never include them.
- Rotate database credentials and encryption keys after any suspected exposure; store separately from the database and test backup/restore/key recovery.
- No automatic rotation, key versioning, or secret manager integration was found.

## Values Not Treated as Secrets

The API base URL, CORS origin, port, and `NODE_ENV` are configuration, not credentials. The placeholder values in `.env.example` are examples, not evidence of production secrets. No live `.env` file was found during this review.
