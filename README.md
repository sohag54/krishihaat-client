# KrishiHaat — Farm-to-Home Harvest Pre-Order Platform (Frontend)

**KrishiHaat** is a full-stack, role-based **Farm-to-Home Harvest Pre-Order Platform** for Bangladesh. It connects verified farmer cooperatives (**Operators**) directly with city buyers (**Users**) so buyers can browse upcoming harvests, pre-order seasonal produce before harvest, pay online in BDT via **SSLCommerz**, and track delivery from farm to home.

## Features

- **Public Storefront:** Hero showcase, 6 latest open in-stock batches on Home, `/batches` with server-side search, category/district filters, sorting, and 9/page pagination, plus `/batches/[id]` with live pre-order calculation and farm reviews.
- **Role-Based Dashboards:**
  - **Buyer (`/dashboard/user`):** Order stats, status-filtered order tracking, payment history, delivered-order rating & review (`1–5` stars), and **PDF invoice download** (`jspdf`).
  - **Operator (`/dashboard/operator`):** Verification status banner, harvest batch creation (with ImgBB image upload & **AI Batch Description Writer**), batch editing/deletion, status cascade (`open` → `dispatched` → `delivered` / `cancelled`), and batch order summaries.
  - **Admin (`/dashboard/admin`):** Platform KPIs & Recharts revenue-by-crop analytics, master crop catalog CRUD, operator verification management, batch oversight, and transaction logs.
- **Gemini AI Harvest Assistant (`/ai`):** Grounded in live open in-stock batches and active catalog crops to help buyers compare prices, districts, and harvest dates.
- **Bilingual & Theme Support:** Instant **Bangla / English (`EN` / `BN`)** language toggle on public pages and **Dark / Light** theme switcher across both public pages and dashboards.

## Technology Stack

- **Framework:** Next.js `16.5.3` (App Router, TypeScript `^5`)
- **Styling & UI:** Tailwind CSS `^4.3.3`, `lucide-react`, `sonner` toasts, `motion` animations, `next-themes`, `recharts`
- **Authentication:** `better-auth` (`^1.7.30`) with MongoDB adapter (`users` collection) + short-lived (`15m`, `HS256`) JWT bridge (`/api/auth/get-jwt`)
- **PDF Invoices:** `jspdf`

## Installation & Setup

```bash
npm install
cp .env.local.example .env.local
npm run dev
```

### Environment Variables (`.env.local`)

| Variable | Description |
| :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Express backend API base URL (e.g. `http://localhost:5000/api`) |
| `NEXT_PUBLIC_IMGBB_API_KEY` | ImgBB client-side image upload key |
| `BETTER_AUTH_SECRET` | BetterAuth server secret (never prefix with `NEXT_PUBLIC_`) |
| `BETTER_AUTH_URL` | Public/local frontend URL (e.g. `http://localhost:3000`) |
| `MONGODB_URI` | MongoDB Atlas URI shared with BetterAuth |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `JWT_SECRET` | Shared `HS256` secret matching `krishihaat-server` `JWT_SECRET` |

## Development & Production Commands

- `npm run dev` — Start Next.js development server on `http://localhost:3000`
- `npm run build` — Build production bundle (`next build`)
- `npm start` — Run production Next.js server (`next start`)
- `npm run lint` — Run ESLint
- `npx tsc --noEmit` — Run TypeScript typecheck
- `node --test tests/*.test.ts` — Run unit and integration tests

## Backend API Connection

This client connects to `krishihaat-server` via `NEXT_PUBLIC_API_URL` using the centralized wrapper in `src/lib/api-client.ts`, which fetches short-lived JWTs from `/api/auth/get-jwt`, attaches `Authorization: Bearer <token>`, and silently refreshes once on `401`.

## Authentication & User Roles

- **Buyer (`user`):** Default role on registration or Google OAuth sign-in; can place pre-orders, pay via SSLCommerz, download invoices, rate delivered orders, and use `/ai`.
- **Operator (`operator`):** Registers with a required `farmName` and starts with `isVerified: false`; an Admin must verify the operator before they can publish or edit batches or use the AI Batch Description Writer.
- **Admin (`admin`):** Provisioned securely in the database (cannot be chosen via public registration); manages crops, verifies operators, and monitors platform analytics.
