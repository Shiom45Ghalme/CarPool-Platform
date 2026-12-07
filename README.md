# CarPool Full-Stack Platform (Next.js + NestJS + Supabase)

This standalone workspace contains the separated full-stack web application:

- `backend/` — Production NestJS 11 REST API (`http://localhost:4000/api/v1`) connected to the existing Supabase PostgreSQL database, Supabase Auth, and Supabase Storage buckets. Interactive OpenAPI / Swagger UI is at `http://localhost:4000/api/docs`.
- `frontend/` — Next.js 15 (App Router, TypeScript) frontend (`http://localhost:3000`) connected strictly to the NestJS backend (`/api/v1/*`).

## Running Locally

1. **Start the NestJS Backend** (terminal 1):
   ```bash
   cd backend
   npm run build
   npm run start:prod
   # or: npm run start:dev
   ```

2. **Start the Next.js Frontend** (terminal 2):
   ```bash
   cd frontend
   npm run dev
   # or production: npm run build && npm run start
   ```

3. Open **`http://localhost:3000/login`** in your browser and use Email/Password, Create Account, or the 1-Click Demo Login buttons (`Buyer`, `Dealer`, `Admin`).
