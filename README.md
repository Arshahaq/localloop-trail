# LocalLoop Trail

Community-powered local tourism marketplace for Karnataka. VTU 3rd semester community project.
Travellers find homestays, guides, experiences and local businesses; hosts accept or decline booking requests; admins moderate everything before it goes public.

## Stack (and one deliberate deviation)
React 19 + TypeScript + Vite + Tailwind 4 + Framer Motion + Lucide + Leaflet/OpenStreetMap on the front end.
**Express + PostgreSQL 16 with our own auth (bcrypt + HTTP-only JWT cookie)** on the back end.
The brief preferred Supabase. No Supabase project or keys were available, and the owner chose a local-only backend, so Supabase Auth, Storage and RLS are **not used**. Authorization is enforced in the API (role + ownership checks on every route); the database enforces integrity (FKs, checks, no-overlap exclusion constraint, status-transition trigger, review-eligibility trigger). See docs/ARCHITECTURE.md.

## Run locally
See **docs/WINDOWS_SETUP.md** for the full Windows walkthrough (also works on macOS/Linux).
```
copy .env.example .env        (then edit DATABASE_URL)
npm install
npm run db:migrate
npm run db:seed
npm run dev:server            (API on :4001)
npm run dev:web               (site on :5180, in a second terminal)
```
Environment variables are documented in `.env.example`. No secrets are committed.
Use a separate PostgreSQL database for this clone (for example `localloop_trail`). Do not point its seed script at a database containing data you want to keep: seeding clears and recreates demo records.

The home page includes a mood-based destination finder and inventory counts. Destination pages include a curated set of local highlights, map-search links, and richer stay/guide/experience cards.

## Vercel deployment
Vercel serves the bundled public catalog in `web/src/static-demo.json` and does not connect to PostgreSQL or require an API deployment. Registration, login, password recovery, business profiles, wishlists, itineraries and suggestions are stored in the current browser only; they do not sync to another device or publish business profiles. Passwords are salted and hashed, but browser-stored accounts are not suitable for sensitive or reused passwords. Booking requests, uploads and email delivery require a hosted API and are not available in this deployment.

To refresh the bundled catalog locally, start the seeded API and run `node scripts/export-static-demo.mjs`. The seeded test accounts below are for local API development only; they do not work on Vercel.

## Local API test accounts (password `LocalLoop#Demo1`)
`tourist@demo.localloop.test`, `host1|host2|host3@demo.localloop.test`, `admin@demo.localloop.test`.

## Tests
`npm run build`, `npx -w web playwright install chromium`, then `npm run test:e2e` (starts the API and preview server and **reseeds - wipes - the database in DATABASE_URL**, so point it at a throwaway database). See docs/TESTING.md.
