# ScamShield AI

**Detect Threats. Protect Your Digital World.**

ScamShield AI is a full-stack cybersecurity web application that evaluates suspicious SMS messages, URLs, emails, and online scam claims using combined deterministic rule checks and server-side Google Gemini AI analysis (`@google/genai`).

## Architecture

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide icons, Recharts, jsPDF.
- **Backend**: Express (`server.ts`) with Zod validation, Helmet security headers, rate limiting, and server-side Gemini Interactions API (`gemini-4-hydrogen`).
- **Database**: Cloud SQL for PostgreSQL via Drizzle ORM (`src/db/schema.ts`). A reference SQL migration with Row Level Security policies is also included at `docs/migration.sql`.
- **Authentication**: Firebase Authentication (Google Sign-In) with server-side ID token verification via `firebase-admin`.

## Environment Variables

Copy `.env.example` and configure runtime secrets:

- `GEMINI_API_KEY`: Server-side Gemini API key (never exposed to browser).
- `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`: Cloud SQL PostgreSQL connection settings.
- `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`: Used for Drizzle Kit schema pushes.
- `ADMIN_EMAIL` (optional): Email granted initial administrator access for the privacy-safe aggregate Admin Console.

## REST API Endpoints

All endpoints below (except `/api/health`) require `Authorization: Bearer <Firebase ID Token>`.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check |
| `GET` | `/api/me` | Get or initialize authenticated user profile |
| `PATCH` | `/api/me` | Update display name |
| `POST` | `/api/analyze/message` | Analyze SMS or chat message |
| `POST` | `/api/analyze/url` | Static structural URL analysis (never visits the URL) |
| `POST` | `/api/analyze/email` | Analyze email headers/body & attachment mentions |
| `POST` | `/api/analyze/general` | Analyze ads, job offers, crypto & lottery claims |
| `GET` | `/api/analyses` | Searchable, filterable, paginated report history |
| `GET` | `/api/analyses/:id` | Retrieve full saved report (owner only) |
| `DELETE` | `/api/analyses/:id` | Delete saved report (owner only) |
| `GET` | `/api/dashboard/stats` | Personal KPI metrics and chart datasets |
| `GET` | `/api/dashboard/activity` | Recent personal analyses |
| `POST` | `/api/feedback` | Submit rating and feedback comment |
| `GET` | `/api/admin/overview` | Admin-only aggregate metrics, users & feedback (no private content) |
| `PATCH` | `/api/admin/users/:id/role` | Admin-only role toggle |

## Security & Uncertainty Principles

- Untrusted user submissions are wrapped in explicit data delimiters so embedded prompt instructions are treated as data, not commands.
- URL inspection is strictly static and never fetches, visits, or downloads external content.
- Sensitive patterns (OTPs, PINs, card digit sequences) are automatically redacted by default before storage and model calls.
- Reports explicitly state uncertainty, false positives/negatives, and limitations — ScamShield AI never claims to guarantee that content is safe.
