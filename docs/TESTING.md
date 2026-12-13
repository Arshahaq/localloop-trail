# Testing

22 Playwright tests (`web/e2e/app.spec.ts`) drive real Chromium against the real API and a seeded Postgres.
Last full run: **22 passed**. Every test also fails on any console error, page error, 5xx response or failed request, and checks for broken images and horizontal overflow where noted.

Covers: homepage, navigation, search (all four tabs), destination filters/sort/map, details, registration + logout + login + session persistence, protected routes and API role enforcement, homestay booking (validation, host accept, confirm, overlap blocked, cancel), guide booking and rejection, experience capacity, host listing management and cross-host isolation, admin approval of submissions and listings, upload validation, review eligibility and moderation, mobile navigation, form validation, planner, wishlist, password reset, axe (WCAG 2 A/AA, serious+critical) on 7 pages.

Bugs the tests found and that were fixed: wrong-owner DELETE returned 200 and leaked open-booking info; edit form could overwrite typed input after late load; logout from the dashboard landed on /login; timezone-shifted booking dates; ragged home grid.

## Not tested / known limits
- OpenStreetMap tiles are stubbed in tests (the build sandbox could not reach that host). Real tile loading is unverified.
- No real photographs are configured (`web/src/photos.ts` is empty), so every image slot shows an honest contour placeholder.
- Lighthouse was not run. Mobile was checked at 375px for overflow and navigation only, not every page visually.
- Screen-reader behaviour was not tested manually; only automated axe checks ran.
- `ERR_ABORTED` requests (browser cancelling on navigation) are ignored by the harness.
