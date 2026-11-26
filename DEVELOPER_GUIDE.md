# SpendWise — Developer & Architecture Guide (`v2.0.0`)

## Repository Structure

```text
SpendWise/
├── api/                         # Vercel CommonJS Serverless Functions (under 12-function Hobby cap)
│   ├── _lib/common.js           # Shared env loader, JWT verifier, rate limiter, Supabase REST helper
│   ├── config.js                # Public Supabase URL & anon/publishable key endpoint
│   ├── config.test.cjs          # Syntax & API security verification suite
│   ├── health.js                # Live auth, database, migration & latency diagnostics
│   ├── public-config.js         # Non-secret system settings & announcement banner
│   ├── errors.js                # Rate-limited sanitized client crash telemetry endpoint
│   ├── account.js               # User role check, support tickets & self-service account deletion
│   └── admin.js                 # Server-verified RBAC Admin Control Center API
├── public/
│   ├── icons/                   # Brand SVG favicon, PWA 192/512 icons, and Open Graph card
│   ├── manifest.webmanifest     # PWA manifest
│   ├── offline.html             # Offline fallback page
│   ├── sw.js                    # Conservative static-asset Service Worker (never caches API/DB)
│   ├── robots.txt               # Crawling rules (blocks /app, /admin, /api, /auth)
│   └── sitemap.xml              # Public marketing & legal URLs
├── supabase/migrations/
│   ├── 20261126000000_spendwise_user_data.sql    # Original per-user JSONB storage (preserved)
│   └── 20261127000000_spendwise_saas_platform.sql # Normalized schema, RLS, RBAC, storage & RPCs
├── src/
│   ├── styles/                  # Design tokens (independent light/dark themes) & global rules
│   ├── types/                   # Strict TypeScript interfaces
│   ├── lib/
│   │   ├── constants.ts         # Currencies, countries, categories, presets, defaults
│   │   ├── calculations.ts      # Pure exact minor-unit decimal money math & recurring engine
│   │   ├── csv.ts               # UTF-8 BOM CSV export & duplicate-detecting CSV importer
│   │   ├── supabaseClient.ts    # Browser Supabase client + Remember Device storage adapter
│   │   ├── dataRepository.ts    # Dual-layer cloud repository (v1 JSONB + v2 normalized compat)
│   │   └── __tests__/           # Vitest unit & component test suites
│   ├── context/                 # ThemeContext, SystemContext, AuthContext
│   ├── components/
│   │   ├── ui/                  # Reusable accessible UI primitives
│   │   ├── charts/              # ChartCanvas with accessible data-table toggle
│   │   ├── auth/                # RequireAuth & RequireAdminRole route guards
│   │   ├── app/                 # CommandPalette (Ctrl+K) & TransactionModal
│   │   └── ErrorBoundary.tsx    # Runtime crash fallback + telemetry
│   ├── layouts/                 # PublicLayout, AppLayout (sidebar + mobile bottom nav), AdminLayout
│   └── pages/
│       ├── marketing/           # Homepage & public SaaS pages
│       ├── legal/               # Legal & Policy Center (8 versioned policies)
│       ├── auth/                # Login, Register, Forgot/Reset Password, Verify, Callback, Onboarding
│       ├── app/                 # All 16 user workspace routes
│       ├── admin/               # Protected Admin Control Center pages
│       └── errors/              # 404, 403, 500 & Maintenance screens
├── index.html                   # Vite entry HTML with font preconnects & metadata
├── vite.config.ts               # Vite build + manual chunking + local /api/* dev middleware
├── vitest.config.ts             # Vitest test configuration
└── vercel.json                  # SPA rewrites & security headers
```

---

## Core Engineering Guarantees

1. **Exact Money Math (`src/lib/calculations.ts`):** All totals convert numbers into integer minor units (`toMinorUnits`) before addition/subtraction, preventing IEEE-754 drift. Currencies are never silently summed together across incompatible currencies.
2. **Backward-Compatible Persistence (`src/lib/dataRepository.ts`):** Works seamlessly both before and after running `20261127000000_spendwise_saas_platform.sql`, preserving existing `public.spendwise_user_data` records and prompting cleanly before importing legacy browser `localStorage` (`spendwise_app_data_v1`).
3. **Security First:** Zero secrets in `VITE_*` variables; RLS enforced on every user and admin table; admin actions double-verified server-side in `api/admin.js` with audit logging.
