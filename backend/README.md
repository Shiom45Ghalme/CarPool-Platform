# CarPool NestJS Backend (`backend/`)

Production-grade **NestJS 11** backend connected to the existing **Supabase PostgreSQL**, **Supabase Auth**, and **Supabase Storage** setup — without altering the existing Supabase schema or root Flutter app.

## Architecture & Security

- **Controllers -> Services -> Repositories**: Clean separation of HTTP routing/validation, domain business rules, and parameterized `pg` queries / atomic PostgreSQL RPC calls (`DatabaseService.withUserContext`).
- **Custom Access & Refresh JWTs**: Verifies user credentials against Supabase Auth (`auth.users`), hydrates live role & dealer KYC context from `public.profiles` / `public.dealers`, and mints short-lived Access JWTs (`15m`) + rotating Refresh JWTs (`7d`) delivered in **both** the JSON response and `HttpOnly; SameSite=Lax` cookies (`carpool_access_token`, `carpool_refresh_token`) ready for Next.js SSR and client fetches.
- **Token Revocation**: `TokenBlacklistService` revokes JTIs on `/auth/logout` and rotates refresh JTIs on `/auth/refresh`.
- **Guards & RBAC**:
  - Global `ThrottlerGuard` (per-IP rate limiting + tighter brute-force limits on `/auth/*`)
  - Global `JwtAuthGuard` with explicit `@Public()` opt-in
  - Global `RolesGuard` (`buyer`, `dealer`, `admin`)
  - `VerifiedDealerGuard` (`@RequireVerifiedDealer()`) ensuring unverified dealers cannot bid on RFQs, bid on weekly auctions, or submit PDI updates
- **HTTP Hardening**: `helmet`, `hpp`, `cookie-parser`, strict Zod startup env validation, strict `ValidationPipe` (`whitelist` + `forbidNonWhitelisted`), 1 MB JSON payload cap, 5 MB magic-byte validated document uploads, `X-Request-Id` tracing middleware, unified RFC-friendly `AllExceptionsFilter`, and `ResponseEnvelopeInterceptor`.

## Running Locally

```bash
cd backend
npm install
npm run start:dev
```

- Base API: `http://localhost:4000/api/v1`
- Swagger UI (OpenAPI for Next.js): `http://localhost:4000/api/docs`

## Next.js Integration Notes

- Set `NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1` in your future Next.js app.
- Include `credentials: 'include'` on `fetch` calls to use automatic `HttpOnly` cookie sessions, or pass `Authorization: Bearer <accessToken>` from `/api/v1/auth/login`.
- You can generate strict TypeScript types directly from `http://localhost:4000/api/docs-json` via `openapi-typescript`.

## Tests & Checks

```bash
npm run typecheck
npm run lint
npm run build
npm test
npm run test:e2e
```
