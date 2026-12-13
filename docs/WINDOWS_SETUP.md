# Windows setup

Tested steps below were verified on Linux by unpacking the ZIP into a clean folder, installing, migrating, seeding, building and running the full Playwright suite. They have **not** been run on Windows itself. If something differs, the "Troubleshooting" list at the end covers the likely causes.

## 1. Install prerequisites
1. **Node.js 22 LTS (22.9 or newer)** - https://nodejs.org (the installer includes npm). Check in PowerShell: `node -v`.
2. **PostgreSQL 16** - https://www.postgresql.org/download/windows/ (EDB installer). Keep the defaults (port **5432**, includes pgAdmin and Command Line Tools). Remember the password you set for the `postgres` user.
3. **Git is not required.**

## 2. Unzip
Extract `localloop.zip` to a path **without spaces**, e.g. `C:\dev\localloop`, then:
```powershell
cd C:\dev\localloop
```

## 3. Create the database
Open PowerShell (psql is in `C:\Program Files\PostgreSQL\16\bin`; add it to PATH or use the full path):
```powershell
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -h localhost -c "CREATE DATABASE localloop_trail;"
```
Enter your postgres password when asked. (Alternatively create a database named `localloop_trail` in pgAdmin.)
The migrations need the `btree_gist` and `pgcrypto` extensions, which ship with the installer; the `postgres` superuser can create them.

## 4. Configure environment
```powershell
copy .env.example .env
notepad .env
```
Set `DATABASE_URL=postgres://postgres:YOUR_PASSWORD@localhost:5432/localloop_trail`. If the password contains `@ : / # ?` URL-encode it (`@` -> `%40`).
Optionally set `JWT_SECRET` (see the comment in the file). Leave the rest as is.

## 5. Install, migrate, seed
```powershell
npm install
npm run db:migrate
npm run db:seed
```
`db:seed` **wipes all data** in that database and loads the demo data. Expected output ends with `Seeded. Demo password for all demo accounts: ...`.

## 6. Run (two terminals, both in the project folder)
```powershell
npm run dev:server     # terminal 1 -> "LocalLoop API on :4001"
npm run dev:web        # terminal 2 -> http://localhost:5180
```
Open http://localhost:5180. Demo logins (all with the password printed by the seed script, `LocalLoop#Demo1`): `tourist@demo.localloop.test`, `host1@demo.localloop.test`, `admin@demo.localloop.test`. These are sample accounts only - do not use them in a real deployment.

## 7. Production-style build (optional)
```powershell
npm run build
npm -w web exec vite preview -- --port 5180
```
(with the API running). Set `NODE_ENV=production` and a real `JWT_SECRET` for any real deployment.

## 8. Run the browser tests (optional)
Use a **separate database** because the test run re-seeds (wipes) the one in `DATABASE_URL`:
```powershell
psql -U postgres -h localhost -c "CREATE DATABASE localloop_trail_test;"
# put DATABASE_URL=...localloop_trail_test in .env (or set $env:DATABASE_URL in the shell), then:
npm run build
npx -w web playwright install chromium
npm run test:e2e
```
Expect 22 passing tests. Screenshots are written to `web/e2e/screens/` (create the folder if missing).

## Environment variables
| Name | Required | Purpose |
|---|---|---|
| DATABASE_URL | yes | PostgreSQL connection string |
| JWT_SECRET | production only | signs session cookies; use a long random value |
| PORT | no (4000) | API port |
| WEB_ORIGIN | no (http://localhost:5180) | allowed browser origin |
| NODE_ENV | no | development / production / test |
| CHROMIUM_PATH | no | only to make Playwright use a specific browser |

## Troubleshooting
- `DATABASE_URL is not set` - the `.env` file is missing or not in the project root next to `package.json`.
- `password authentication failed` - wrong password in `DATABASE_URL`.
- `extension "btree_gist" is not available` - PostgreSQL was installed without contrib modules; reinstall with the EDB installer.
- `Port 4000/5173 in use` - change `PORT` / stop the other program.
- `'--env-file-if-exists' is not allowed in NODE_OPTIONS` or unknown option - Node is older than 22.9; update Node.
- Images missing - ensure `web/public/images/` assets are present and mapped in `web/src/photos.ts`.
- The map shows grey tiles - needs internet access to tile.openstreetmap.org.
