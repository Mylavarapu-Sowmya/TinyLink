# TinyLink

TinyLink is a small URL shortener web app similar to bit.ly, built with:

- Next.js 14 (App Router)
- Tailwind CSS
- Prisma + PostgreSQL
- Neon (recommended) for Postgres
- Recharts for click analytics
- QRCode for QR generation
- bcryptjs for password-protected links

## Core Features

- Create short links with optional custom code.
- Redirect `/:code` -> original URL using HTTP 302.
- Track total clicks and last clicked time.
- Delete links (after deletion `/:code` returns 404).
- Dashboard `/`:
  - Table of all links
  - Short code, target URL, total clicks, last clicked, expiry, password flag
  - Actions: Add, Delete
  - Search/filter by code or URL
  - Sorting by created time, total clicks, last clicked, expiry, code
- Stats page `/code/:code`:
  - Shows link details
  - QR code
  - Total clicks, created time, last clicked, expiry, max clicks
  - Click analytics chart (Recharts) with toggle for last 7 or 30 days
- Redirect `/:code`:
  - 302 redirect on success
  - Increments totalClicks and lastClickedAt
  - Stores click events for analytics
  - Respects expiration (date) and maxClicks
- Health check `/healthz`:
  - Returns `{ ok: true, version: "1.0", ... }`

## Extra Features

- **Password-protected links**:
  - Optional password when creating a link.
  - Password is stored as a bcrypt hash.
  - Redirect requires the password via `?pwd=` query parameter.
  - Stats page explains and helps you test password-protected redirects.

- **Click analytics chart**:
  - `/code/:code` shows chart of clicks over time.
  - Toggle between last **7 days** and **30 days**.
  - Uses a `ClickEvent` table for per-click tracking.

## API Endpoints

- `POST /api/links` – Create link (409 if code exists)
- `GET /api/links` – List all links
- `GET /api/links/:code` – Stats for one code
- `DELETE /api/links/:code` – Delete link
- `GET /api/links/:code/analytics?range=7|30` – Click stats
- `GET /:code` – Redirect (302 or 404)
- `GET /healthz` – Health check
- `GET /api/qrcode/:code` – QR code (returns data URL)

## Project Structure

- `app/`
  - `page.tsx` – Dashboard (create/list/delete links)
  - `code/[code]/page.tsx` – Stats page with analytics + QR
  - `[code]/route.ts` – Redirect logic
  - `healthz/route.ts` – Health endpoint
  - `api/links/route.ts` – Create + list links
  - `api/links/[code]/route.ts` – Get + delete link
  - `api/links/[code]/analytics/route.ts` – Click analytics
  - `api/qrcode/[code]/route.ts` – QR code generation
- `prisma/schema.prisma` – Prisma models
- `lib/db.ts` – Prisma client singleton
- `app/globals.css` – Tailwind global styles

## Getting Started (Local Development)

1. Install dependencies:

   \`\`\`bash
   npm install
   \`\`\`

2. Create `.env` from `.env.example`:

   \`\`\`bash
   cp .env.example .env
   \`\`\`

   Then edit `.env` and set:

   - `DATABASE_URL` – your Postgres connection string (e.g., from Neon)
   - `NEXT_PUBLIC_BASE_URL` – usually `http://localhost:3000` in dev

3. Initialize the database via Prisma:

   \`\`\`bash
   npx prisma generate
   npx prisma db push
   \`\`\`

4. Run the dev server:

   \`\`\`bash
   npm run dev
   \`\`\`

   Visit `http://localhost:3000`.

## Using Neon (Recommended)

1. Go to Neon.tech and create a free Postgres project.
2. Grab the connection string (e.g. `postgresql://user:pass@host/db?sslmode=require`).
3. Put it into `DATABASE_URL` in `.env`.
4. Run:

   \`\`\`bash
   npx prisma db push
   \`\`\`

   to create the tables on Neon.

## Deploying to Vercel

1. Push this project to a GitHub repository.
2. Go to Vercel and import your GitHub repo.
3. In Vercel project settings, add Environment Variables:

   - `DATABASE_URL` – same as your Neon URL
   - `NEXT_PUBLIC_BASE_URL` – your production URL (e.g., `https://your-app.vercel.app`)

4. Deploy the project.

Vercel will run `npm install`, `npm run build`, etc.  
If needed, you can also run `npx prisma db push` locally *before* pushing, so the schema is already on your DB.

## How Password Protection Works (for Interview)

- When a password is provided while creating a link:
  - Backend hashes it with bcrypt and stores `passwordHash` on the `Link`.
- During redirect `GET /:code`:
  - If `passwordHash` is set, the handler reads `?pwd=` from the query string.
  - It uses `bcrypt.compare` to verify the password.
  - If incorrect or missing, it returns `401` JSON with an explanatory message.
- On the stats page:
  - A small UI lets you type the password and open the redirect in a new tab.
  - This visually demonstrates the protection for interviewers.

## How Analytics Works (for Interview)

- Each redirect:
  - Updates `totalClicks` and `lastClickedAt`.
  - Creates a `ClickEvent` row with `createdAt`.
- For `/api/links/:code/analytics?range=7|30`:
  - Backend queries ClickEvent in the selected range.
  - Groups by day into buckets (0 clicks allowed).
  - Returns an array like: `{ date: "2025-11-20", count: 3 }`.
- On `/code/:code`, the React component:
  - Calls this API when range (7 or 30) changes.
  - Feeds the data into a Recharts `<LineChart>`.

## Assignment Requirements Mapping

- **Dashboard**: `/` (list, add, delete) ✅
- **Stats page**: `/code/:code` ✅
- **Redirect**: `/:code` (302 or 404) ✅
- **Health**: `/healthz` ✅
- **API endpoints**:
  - `POST /api/links` ✅
  - `GET /api/links` ✅
  - `GET /api/links/:code` ✅
  - `DELETE /api/links/:code` ✅

This project is fully ready for:

- Hosting on Vercel + Neon
- Code review on GitHub
- Recording a walkthrough video
