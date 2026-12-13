# Architecture
Browser (React SPA, code-split) -> `/api` (Express) -> PostgreSQL.
- **Auth:** bcrypt hashes; JWT in an HTTP-only SameSite=Lax cookie; user and role re-read from the DB on every request, so deactivation and role changes apply immediately. Admin role cannot be self-registered. Origin check on state-changing requests. Rate limiting on auth endpoints.
- **Authorization:** `requireRole` + ownership in SQL (`where owner_id = $user`). Non-owners get the same 404 as a missing record. Frontend route guards are UX only.
- **Integrity in the database:** exclusion constraint prevents two accepted/confirmed homestay stays overlapping; trigger restricts booking status transitions; trigger allows a review only from the tourist on a completed booking.
- **Workflow:** pending -> accepted/rejected/cancelled; accepted -> confirmed/cancelled; confirmed -> completed/cancelled. Every change is logged in `booking_status_history` and notifies the other party. No payments.
- **Moderation:** new listings, submissions, reviews and verification requests start pending and are invisible publicly until an admin approves.
- **Uploads:** 2 MB limit; type decided from file content (JPG/PNG/WebP magic bytes), random filenames. Files are stored on local disk (`server/uploads`).
- **Planner:** deterministic, uses published listings only; no live availability or travel times are invented.
