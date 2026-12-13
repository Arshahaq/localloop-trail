# Features and honest status
**Done:** public site (home, explore with list/map, destination/homestay/guide/experience/business pages, hidden gems with submission form, trip planner with save, about, community impact, contact, terms, privacy, login, register, forgot password); tourist dashboard (overview, bookings + detail + cancel/confirm + review, wishlist, trip plans, reviews, submissions, notifications, profile); business dashboard (overview, listings add/edit/delete, business profile, requests, calendar, reviews, analytics, verification); admin (overview, users, verification, destinations, homestays, guides, experiences, businesses, submissions, bookings, review moderation, reports).
**LocalLoop Trail additions:** 17 curated Karnataka destinations; more clearly labelled sample stays, guides and experiences; destination detail pages with local highlight cards, responsible-visit notes and map-search links; a home-page trip-mood finder and live inventory counts; and scroll-reveal motion that respects reduced-motion preferences.

**Not done / differs from the brief:**
- Supabase (Auth, Storage, RLS) not used - see README. No Row Level Security policies exist.
- Platform Settings page not built (nothing real to configure).
- Email is not sent: password reset returns the token in the response outside production; Contact form validates but delivers nothing; email verification not implemented.
- Business image upload and listing photo upload UI not built (upload API exists and is used for community submissions only).
- Guide availability editing UI not built (guides get 90 days open on creation).
- Booking Details for admins read-only; Saved Destinations is part of Wishlist.
- Demo listings are not real providers; no reviews are seeded (that would create fake testimonials). Editorial imagery and original illustrations are not photos of the sample properties.
- Impact figures are live DB counts, labelled sample data while demo rows exist.
