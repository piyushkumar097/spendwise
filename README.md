# SpendWise — Personal Finance, Budgeting & SaaS Platform

**Version:** `2.0.0`  
**Stack:** React 19 · TypeScript · Vite · React Router · Motion · Chart.js · Lucide Icons · Vercel Serverless Functions (`/api/*`) · Supabase Auth & PostgreSQL (RLS)

---

## Architecture Overview

SpendWise is a multi-surface personal finance SaaS platform engineered with strict separation between public pages, user-isolated financial workspaces, and server-verified administrative controls:

1. **Public Marketing & Legal Website (`/`, `/features`, `/pricing`, `/about`, `/security`, `/faq`, `/contact`, and 8 policy routes):**
   - Responsive editorial landing page with live interactive previews (clearly labeled illustrative data), zero fake testimonials/metrics, and a complete Legal & Policy Center (`/privacy-policy`, `/terms-of-service`, `/financial-disclaimer`, `/cookie-policy`, `/data-deletion`, `/refund-policy`, `/acceptable-use-policy`, `/disclaimer`).
2. **Authentication & Guided Onboarding (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/auth/callback`, `/onboarding`):**
   - Supabase Auth (Email/Password with verification + Google OAuth PKCE flow), password strength scoring, Remember Device storage adapter, and a 3-step skippable onboarding wizard that initializes accounts cleanly with **zero fake transactions**.
3. **Protected User Application (`/app/*`):**
   - `/app/dashboard`: Customizable widget layout, net cashflow, savings rate, available budget, Student Mode Pocket Money tracker, projected end-of-month spend, and 80%/100% alert banners.
   - `/app/transactions`: Search, multi-filter, sort, pagination, bulk selection/deletion, receipt attachment drawer, UTF-8 BOM CSV export, and duplicate-checked CSV import.
   - `/app/expenses` & `/app/income`: Fast 1-tap quick-add presets, merchant/payment methods, and income source analytics.
   - `/app/budgets` & `/app/categories`: Monthly/weekly/annual/custom budgets, rollover support, category caps vs. actual variance charts, and custom category colors.
   - `/app/analytics` & `/app/reports`: Chart.js visualizations with keyboard-accessible data tables and print/PDF-ready statements.
   - `/app/goals`, `/app/recurring`, `/app/accounts`: Savings milestones, duplicate-safe automated recurring schedules, and account balance calculation.
   - `/app/notifications`, `/app/profile`, `/app/settings`, `/app/security`, `/app/help`: Alert preferences, JSON backup export, password management, global session revocation, self-service account deletion, and `Ctrl+K` Command Palette.
4. **Protected Admin Control Center (`/admin/*`):**
   - Route-split administrative console verifying caller JWT + `public.user_roles` server-side via `/api/admin`. Supports aggregated platform analytics (never exposing personal user ledgers), user metadata & suspension/role management, immutable `admin_audit_logs`, system configuration, and `/api/health` monitoring.

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure local environment variables (.env.local is gitignored)
cp .env.example .env.local
# Populate SUPABASE_URL and SUPABASE_ANON_KEY (and optionally SUPABASE_SERVICE_ROLE_KEY for /admin)

# 3. Start Vite dev server (includes built-in /api/* Vercel handler middleware)
npm run dev
```

Or test with full Vercel CLI emulation:
```bash
vercel.cmd dev
```

---

## Verification & Testing Commands

```bash
npm run typecheck   # Strict TypeScript check
npm run test        # Vitest unit & React UI suite
npm run test:api    # Vercel serverless handler syntax & security checks
npm run build       # Production Vite bundle -> dist/
npm run verify      # Runs all four checks sequentially
```

See [DEPLOYMENT.md](./DEPLOYMENT.md) for Supabase SQL migrations, Google OAuth redirect setup, Super Admin initialization, and Vercel environment setup.
