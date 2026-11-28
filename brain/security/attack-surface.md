# Attack Surface

## Scope

This document reflects the current files in the workspace. No deployment/infrastructure manifests, production environment, Git history, or live database were available. “Not present” means not found in reviewed project source/configuration; it does not rule out controls supplied by an external hosting platform.

## HTTP Endpoints

All routes are mounted below `/api` in `backend/src/app.ts`.

| Method and path | Exposure | Authentication / authorization | Inputs and behavior |
|---|---|---|---|
| `GET /api/health` | Public | None | Returns status and current timestamp; may reveal service availability. |
| `POST /api/auth/register` | Public | None | JSON `name`, `email`, `password`; Zod validates lengths/format; creates a `VIEWER` and returns user plus JWT. |
| `POST /api/auth/login` | Public | None | JSON `email`, `password`; bcrypt comparison; returns user plus JWT on success. Generic invalid-credential message. |
| `GET /api/auth/me` | Authenticated | Bearer JWT | Returns current identity/role claim. |
| `GET /api/accounts` | Authenticated | Bearer JWT; account service scopes by user ID | Returns account records with post counts; full Prisma records include nullable provider-token fields if populated. |
| `GET /api/analytics/overview` | Authenticated | Bearer JWT; aggregates only current user's accounts | Optional `from`, `to`, `platform`; validates dates and ordering, but imposes no maximum span/result bound. |
| `GET /api/posts` | Authenticated | Bearer JWT; query scopes through owning account | Optional platform, cursor, limit; limit is 1–100; includes related full social account and latest metrics. |
| `POST /api/seed` | Authenticated | Bearer JWT and `ADMIN`; controller returns 404 if `NODE_ENV=production` | Runs demo seeding in non-production. The separate CLI seeder has no production guard. |
| Other paths | Not found | N/A | Express not-found handler returns 404 JSON. |

No separate internal-only HTTP route, health detail endpoint, password reset, user administration, OAuth callback, webhook, or write API for social content was found. “Internal” here denotes authenticated application endpoints, not a distinct private network listener.

## Authentication, Authorization, and Session Surfaces

- Public account registration and login are in `backend/src/routes/authRoutes.ts`.
- Passwords are bcrypt-hashed at cost 12 and compared on login. Registration always assigns `VIEWER`.
- JWTs carry user ID, email, and role; default expiry is one day. Middleware verifies the bearer token but does not query current user/role or support revocation.
- Browser stores JWT in `localStorage`, then Axios adds an Authorization header. Client-side protected routes are navigation UX only; API middleware is the server-side boundary.
- `authorizeRoles` is applied to the seed route; accounts/analytics/posts require authentication and user scoping but no additional role restriction.
- No cookie/session implementation, refresh endpoint, logout endpoint, password-reset flow, MFA, or account lockout was found.

## User-Controlled Inputs

- Auth JSON body: name (trimmed, 2–80), email format, password (10–128 for registration; 1–128 for login).
- Analytics query: optional coercible dates and enum platform; invalid order rejected; no maximum range.
- Posts query: enum platform, integer limit 1–100, optional cursor string.
- JSON parser accepts request bodies up to 1 MB.
- Zod validation errors are mapped to 400 responses. Generic error handler returns generic 500 text and logs error object.
- Prisma query API is used; no raw SQL, dynamic SQL, shell execution, or user-controlled filesystem path was found.

## File Uploads and Storage

- **Uploads:** No upload endpoint, multipart parser, object-storage SDK, or file processing flow found.
- **Application storage:** PostgreSQL through Prisma stores users, social accounts, posts, post metrics, and audience metrics. Foreign-key relations cascade on delete. No object/blob store, Redis, or filesystem-backed user data store found.
- **Browser storage:** JWT and serialized user profile are stored in localStorage. This is script-readable storage and persists across reloads until removed/cleared.
- **Provider-token storage:** Nullable access/refresh token columns exist in PostgreSQL. No current OAuth writer; account and post service response shapes can serialize them if populated.
- **Database transport/access controls:** PostgreSQL TLS, network allowlists, role grants, backups, and at-rest encryption are deployment-dependent and not configured in repository files.

## Webhooks and Third-Party Integrations

- **Webhooks:** No inbound webhook route or signature-verification implementation found.
- **Social platform APIs:** YouTube and Instagram adapters normalize already-supplied objects. No HTTP client calls, OAuth exchange, callback route, or token refresh flow was found.
- **General outbound HTTP:** Axios is used in the frontend to call the configured API. Backend dependency list includes Axios, but no backend outbound request use was found in reviewed source.
- **Fonts:** `frontend/index.html` loads fonts from Google Fonts, creating a browser request to that third party. No integrity pinning or local self-hosting is configured.
- **Dependencies:** npm packages are resolved via the npm registry and pinned in `package-lock.json`; there is no repository CI or automated vulnerability scanning configuration. A read-only `npm audit --omit=dev` reported five advisories in the installed dependency tree; applicability should be assessed against resolved packages and runtime paths.

## Administrative Surfaces

- No user-management or role-editing API exists.
- Self-registration cannot request a role and always creates `VIEWER`.
- The only observed HTTP admin action is the seed endpoint, gated by `ADMIN` and hidden in production mode.
- CLI `npm run db:seed` is an operator surface that creates a fixed-credential admin if absent and prints bootstrap sign-in information. It does not enforce a non-production environment.
- Admin provisioning, emergency access, audit trails, and privileged-user MFA are not implemented in repository source.

## Network and Deployment Exposure

- `backend/src/server.ts` binds using `app.listen(PORT)` without an explicit host; actual interface exposure depends on the runtime/container/network platform.
- CORS origin list is configured via `CORS_ORIGIN`, defaults to local Vite origin, and enables credentials. The API uses bearer Authorization rather than cookies. CORS is not a replacement for authentication or network controls.
- `frontend/.env.example` points to local HTTP API. `backend/.env.example` uses local PostgreSQL. These are examples only; production values were unavailable.
- No Dockerfile, Compose file, Kubernetes manifest, IaC, reverse proxy, TLS certificate/configuration, deployment workflow, or firewall configuration was found.
- No explicit Helmet/security headers, CSP, HSTS, frame restriction, content-type protection, trusted proxy policy, or request rate-limit middleware is configured in the application.

## Externally Reachable Surfaces and Review Notes

- If deployed on a public network, public auth endpoints and health endpoint are externally reachable; protected routes require JWT verification.
- Request body size is capped and routes use input validation; analytics query scope is unbounded by date span.
- No unsafe HTML rendering API or explicit XSS sink was found in the reviewed React source. Default React text rendering escapes content.
- Bearer-token/localStorage design is not an ambient-cookie flow; classic CSRF is not established by the current implementation. If authentication changes to cookies, add appropriate CSRF controls.
- No actual production host, API origin, secret values, database instance, or external social integration could be inspected.
