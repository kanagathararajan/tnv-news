# Backend API Configuration Guide

This frontend builds and runs with **no mandatory environment variables**. Until the backend service is developed and deployed, `VITE_API_BASE_URL` remains optional and empty in `.env.example`.

## Current Behavior (No Backend Configured)

- `VITE_API_BASE_URL` is read optionally via `src/config/env.ts` (`APP_ENV.apiBaseUrl`).
- When `VITE_API_BASE_URL` is unset or empty, `isBackendConfigured()` returns `false`.
- **No network/API requests are sent** when the backend URL is unavailable.
- The app runs against the local adapter (`src/services/mockApi.ts`), starts with empty collections and no demo accounts/data, and renders empty states across all views.
- There are **no additional mandatory environment variables** required to run `npm run dev` or `npm run build`.

## Configuring `VITE_API_BASE_URL` Later

When your backend API is ready:

1. **Local development:** Copy `.env.example` to `.env.local` (do not commit `.env.local`) and set the base URL of your running backend:

   ```env
   VITE_API_BASE_URL=http://localhost:8080
   ```

2. **Staging / Production:** Set `VITE_API_BASE_URL` in your hosting platform or CI/CD build environment (for example, `https://api.your-domain.com`), then rebuild the frontend (`npm run build`). Because Vite embeds `VITE_*` variables at build time, changing the value requires a rebuild.

3. **Trailing slashes:** `normalizeApiBaseUrl()` in `src/config/env.ts` automatically trims whitespace and strips trailing slashes (e.g., `https://api.your-domain.com/` becomes `https://api.your-domain.com`).

4. **Security reminder:** Any variable prefixed with `VITE_` is exposed in the client bundle. Never place private API keys, database credentials, JWT signing secrets, or service tokens in `VITE_*` variables. Keep all secrets strictly on the backend server.

## Connecting the Real Backend Adapter

1. Implement the service interfaces defined in `src/services/apiContract.ts` (`TnvBackendServiceContract`) using `APP_ENV.apiBaseUrl` and gate any remote requests behind `isBackendConfigured()`.
2. Replace `mockApi` imports in `src/context/AppContext.tsx` with your new service client. UI components and pure business-logic modules under `src/utils/` do not need to change.
3. Enforce authentication, password hashing, session/token handling, and role-based authorization strictly on the server (frontend role checks exist only for UX).
4. Follow `docs/DISTRICT_ASSIGNMENT_BACKEND_REQUIREMENTS.md` for strict one-to-many District Admin assignment constraints and atomic endpoints.
5. Once live APIs are active, remove `src/services/mockApi.ts` and the empty `src/mock/{users,articles,reports}.ts` files.
