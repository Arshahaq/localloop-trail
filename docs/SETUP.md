# Setup
See README. Requirements: Node 22, PostgreSQL 16 (needs `btree_gist` and `pgcrypto`, both in contrib). In production set `NODE_ENV=production`, a strong `JWT_SECRET`, `WEB_ORIGIN`, serve the built `web/dist` behind a proxy that forwards `/api` and `/uploads`, and use HTTPS (cookies become `Secure`). To add photos, fill `web/src/photos.ts` with licensed image URLs and credits.
