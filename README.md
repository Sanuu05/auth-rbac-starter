# Auth + RBAC Starter

Production-style authentication and role-based access control for Node.js APIs — the auth layer every SaaS needs, built the way it should be built.

**Stack:** Node.js · Express · TypeScript · JWT · bcrypt · Zod · PostgreSQL-ready

**Live demo:** https://auth-rbac-starter.onrender.com — open it in a browser and use the register/login/RBAC demo forms on the page (or call the API below directly). Note: this runs on Render's free tier, so the first request after ~15 minutes idle can take ~50 seconds to wake up. The demo uses an in-memory store, so registered users reset whenever the service restarts.

## Features

- Register / login with bcrypt password hashing (cost 12)
- Short-lived JWT **access tokens** (15 min) + **refresh tokens with rotation**
- Refresh tokens stored only as SHA-256 hashes; reuse of a rotated token revokes all sessions (theft detection)
- **Role-based access control** — `admin` / `manager` / `user` guards (`requireAuth`, `requireRole`)
- Correct status codes everywhere: `400` validation · `401` unauthenticated · `403` forbidden · `404` not found · `409` duplicate email
- No user enumeration: wrong password and unknown email return the same message
- Client can never set its own role at registration
- Rate limiting on auth endpoints, Helmet headers, request-size limits
- Zod validation on every input
- Store interface with in-memory demo implementation + `schema.sql` for PostgreSQL — swap the store, routes don't change

## Architecture

```
src/
  routes/auth.ts      register, login, refresh (rotation), logout, me
  routes/users.ts     role-protected user listing + role changes
  middleware/auth.ts  requireAuth (401) + requireRole (403)
  middleware/error.ts central error handler, Zod -> 400
  store/store.ts      Store interface + in-memory implementation
  utils/tokens.ts     access/refresh signing, token hashing
schema.sql            PostgreSQL tables for production
tests/                end-to-end API tests (node:test)
```

Authentication (who are you?) and authorization (are you allowed?) are separate middleware on purpose — mixing them is how permission bugs happen.

## API

| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | public | Create account (role forced to `user`) → 201 |
| POST | `/api/auth/login` | public | Login → access + refresh tokens |
| POST | `/api/auth/refresh` | public | Rotate refresh token → new token pair |
| POST | `/api/auth/logout` | authenticated | Revoke refresh session |
| GET | `/api/auth/me` | authenticated | Current user |
| GET | `/api/users` | admin, manager | List users |
| PATCH | `/api/users/:id/role` | admin | Change a user's role |
| GET | `/health` | public | Health check |

## Run it

```bash
npm install
cp .env.example .env   # set your own secrets
npm run dev            # http://localhost:4000
npm test               # build + end-to-end tests
```

```bash
curl -X POST localhost:4000/api/auth/register \
  -H 'content-type: application/json' \
  -d '{"name":"Shantanu","email":"you@example.com","password":"password123"}'
```

## Security decisions

- **Why two tokens?** Access tokens are stateless and short-lived, so a leak expires fast. Refresh tokens are stateful (hashed in DB) so they can be revoked instantly on logout or theft.
- **Why rotation?** If a refresh token is stolen and used, the real user's next refresh fails — and reuse detection revokes every session.
- **Why hash refresh tokens?** A database leak should not hand out live sessions, same reason passwords are hashed.
- **Why 401 vs 403?** 401 = not logged in. 403 = logged in but not allowed. Frontends handle them differently.

## Production notes

The demo store is in-memory so it runs with zero setup. For production, implement the `Store` interface against PostgreSQL using `schema.sql`, put refresh tokens in httpOnly cookies, and add email verification + password reset flows.

Built by [Shantanu Saha](https://shantanusaha.in) — Full-Stack & React Native Developer.
