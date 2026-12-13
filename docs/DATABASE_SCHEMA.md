# Database schema
Migrations: `db/migrations/001_schema.sql`, `002_local_tip.sql` (run with `npm run db:migrate`).
Tables: profiles, destinations, destination_images, homestays, homestay_amenities, guides, guide_availability, experiences, local_businesses, business_images, bookings, booking_status_history, reviews, wishlists, wishlist_items, trip_plans, trip_plan_items, community_submissions, notifications, business_verifications (+ schema_migrations).
Key constraints: `bookings` has a single-target CHECK (exactly one of homestay/guide/experience), date CHECKs, GiST exclusion `no_overlapping_homestay_holds`, and a status-transition trigger. `reviews.booking_id` is UNIQUE with an eligibility trigger. Coordinates are approximate town centres (`coordinates_note`), not exact addresses.
Note: `business_images` and `destination_images` exist but nothing populates them yet.
