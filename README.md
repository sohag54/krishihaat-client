# KrishiHaat — Farm-to-Home Harvest Pre-Order Platform (Frontend)

**KrishiHaat** is a full-stack, role-based **Farm-to-Home Harvest Pre-Order Platform** for Bangladesh. It connects verified farmer cooperatives (**Operators**) directly with city buyers (**Users**) so buyers can browse upcoming harvests, pre-order seasonal produce before harvest, pay online in BDT via **SSLCommerz**, and track delivery from farm to home.

## Live Deployment URLs

- **Frontend Live App (Vercel):** https://krishihaat-client-ruby.vercel.app/
- **Backend API (Render):** https://krishihaat-server-o10h.onrender.com/

## Features

- **Public Storefront:** Hero showcase, 6 latest open in-stock batches on Home, `/batches` with server-side search, category/district filters, sorting, and 9/page pagination, plus `/batches/[id]` with live pre-order calculation and farm reviews.
- **Role-Based Dashboards:**
  - **Buyer (`/dashboard/user`):** Order stats, status-filtered order tracking, payment history, delivered-order rating & review (`1–5` stars), and **PDF invoice download** (`jspdf`).
  - **Operator (`/dashboard/operator`):** Verification status banner, harvest batch creation (with ImgBB image upload & **AI Batch Description Writer**), batch editing/deletion, status cascade (`open` → `dispatched` → `delivered` / `cancelled`), and batch order summaries.
  - **Admin (`/dashboard/admin`):** Platform KPIs & Recharts revenue-by-crop analytics, master crop catalog CRUD, operator verification management, batch oversight, and transaction logs.
- **Gemini AI Integration (`/ai` & Operator Add Batch):**
  - **Harvest Assistant (`/ai`):** Buyer-only conversational advisor calling `POST /api/ai/assistant` on the Express server, grounded in live open in-stock batches and active crops from MongoDB.
  - **AI Batch Description Writer (`/dashboard/operator/add-batch`):** Verified-operator copywriting helper calling `POST /api/ai/batch-description` from crop, district, and quality keywords.
  - **Server-Side Security & Configuration:** All Gemini API calls run strictly on the Express backend (`krishihaat-server`) using server-side `GEMINI_API_KEY` and `GEMINI_MODEL` (default `gemini-2.5-flash`); `GEMINI_API_KEY` must never be exposed to the browser or prefixed with `NEXT_PUBLIC_`.
  - **Current Provider Limitation & Error Handling:** The currently configured Google AI Studio / Google Cloud project has free-tier access disabled, so live AI requests may return `503 AI_UPSTREAM_ERROR` until the server is configured with a `GEMINI_API_KEY` from a Google project that has Gemini API access enabled. The UI handles provider errors gracefully (displaying user-friendly error alerts/toasts without breaking page flows).
- **Bilingual & Theme Support:** Instant **Bangla / English (`EN` / `BN`)** language toggle on public pages and **Dark / Light** theme switcher across both public pages and dashboards.

## Technology Stack & Packages

- **Framework:** `next` (`16.5.3`, App Router), `react` (`19.3.1`), `react-dom` (`19.3.1`), `typescript` (`^5`)
- **Styling & UI:** `tailwindcss` (`^4.3.3`), `lucide-react` (`^1.94.0`), `sonner` (`^2.0.8`), `motion` (`^15.0.3`), `next-themes` (`^0.4.6`), `recharts` (`^3.11.3`), `clsx` (`^2.1.1`), `tailwind-merge` (`^3.7.3`), `class-variance-authority` (`^0.7.1`)
- **Authentication:** `better-auth` (`^1.7.30`), `mongodb` (`^7.10.1`), `jose` (`^6.3.1`, short-lived `15m` `HS256` JWT bridge at `/api/auth/get-jwt`)
- **PDF Invoices:** `jspdf` (`^4.x`)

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

## Demo & Evaluation Accounts

Seeded demo accounts on the live site (seeded via `npm run seed` in `krishihaat-server`):

- **Admin:** `admin@krishihaat.demo` (`role: "admin"`)
- **Verified Operators:** `operator1@krishihaat.demo`, `operator2@krishihaat.demo` (`role: "operator"`, `isVerified: true`)
- **Pending Operator:** `operator.pending@krishihaat.demo` (`role: "operator"`, `isVerified: false`)
- **Buyers:** `buyer@krishihaat.demo`, `buyer2@krishihaat.demo` (`role: "user"`)
- **Evaluation Password:** Configured privately via `SEED_DEFAULT_PASSWORD` and shared separately with the evaluator in the private submission form (never committed to public Git repositories).
