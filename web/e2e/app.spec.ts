import AxeBuilder from '@axe-core/playwright';
import { test, expect, login, noOverflow, brokenImages } from './fixtures';

const TOURIST = 'tourist@demo.localloop.test', HOST = 'host1@demo.localloop.test', ADMIN = 'admin@demo.localloop.test';
const future = (n: number) => { const d = new Date(Date.now() + n * 864e5); return d.toISOString().slice(0, 10); };
test.afterEach(async ({ problems }) => { expect(problems, 'console errors / failed requests').toEqual([]); });

test('1. homepage loads with key sections, no broken images', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Discover the places that feel like home');
  await expect(page.getByRole('heading', { name: /Where Karnataka begins/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: /aren’t on every map/ })).toBeVisible();
  await expect(page.getByText('Sample data').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: /next favourite place is closer than you think/i })).toBeVisible();
  expect(await brokenImages(page)).toEqual([]);
  expect(await noOverflow(page)).toBe(true);
  await page.screenshot({ path: 'e2e/screens/home-desktop.png', fullPage: true });
});

test('2. navigation works', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' });
  for (const [name, path] of [['Explore', '/explore'], ['Homestays', '/homestays'], ['Local Guides', '/guides'], ['Experiences', '/experiences'], ['Hidden Gems', '/hidden-gems'], ['Community', '/community']] as const) {
    await nav.getByRole('link', { name }).click(); await expect(page).toHaveURL(path); await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
  await page.goto('/nope'); await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('3. hero search works for each category', async ({ page }) => {
  await page.goto('/');
  await page.getByPlaceholder(/Where to/).fill('Hampi'); await page.getByRole('button', { name: 'Search' }).click();
  await expect(page).toHaveURL(/\/explore\?search=Hampi/); await expect(page.getByRole('heading', { name: 'Hampi' }).first()).toBeVisible(); await expect(page.getByRole('heading', { name: 'Coorg' })).toHaveCount(0);
  await page.goto('/'); await page.getByRole('tab', { name: 'Homestays' }).click(); await page.getByPlaceholder(/Where to/).fill('Gokarna'); await page.getByRole('button', { name: 'Search' }).click();
  await expect(page).toHaveURL(/\/homestays\?search=Gokarna/); await expect(page.getByText('Coastal Cottage (Demo)')).toBeVisible();
  await page.goto('/'); await page.getByRole('tab', { name: 'Local guides' }).click(); await page.getByPlaceholder(/Where to/).fill('Badami'); await page.getByRole('button', { name: 'Search' }).click();
  await expect(page.getByText('Demo Guide — Badami')).toBeVisible();
  await page.goto('/'); await page.getByRole('tab', { name: 'Experiences' }).click(); await page.getByPlaceholder(/Where to/).fill('Udupi'); await page.getByRole('button', { name: 'Search' }).click();
  await expect(page.getByText('Udupi Kitchen Experience (Demo)')).toBeVisible();
});

test('3b. hero search rejects a past check-in date', async ({ page }) => {
  await page.goto('/'); await page.getByRole('tab', { name: 'Homestays' }).click();
  await page.locator('input[type=date]').first().evaluate((el: HTMLInputElement) => { el.removeAttribute('min'); });
  await page.locator('input[type=date]').first().fill('2020-01-01'); await page.getByRole('button', { name: 'Search' }).click();
  await expect(page.getByRole('alert')).toContainText('cannot be in the past');
});

test('4. destination filters, sorting and map view work', async ({ page }) => {
  await page.goto('/explore');
  await expect(page.getByText(/17 destinations/)).toBeVisible();
  await page.getByLabel('Category').selectOption('heritage'); await expect(page.getByText(/5 destinations/)).toBeVisible();
  await page.getByLabel('District').selectOption('Bagalkot'); await expect(page.getByText(/1 destinations/)).toBeVisible(); await expect(page.getByRole('heading', { name: 'Badami' })).toBeVisible();
  await page.getByLabel('Category').selectOption(''); await page.getByLabel('District').selectOption(''); await page.getByLabel('Sort by').selectOption('name');
  // Poll: the list re-fetches after the dropdown changes, so wait until it is actually sorted.
  await expect.poll(async () => { const n = await page.locator('article h3').allInnerTexts(); return n.length === 17 && JSON.stringify(n) === JSON.stringify([...n].sort((a, b) => a.localeCompare(b))); }).toBe(true);
  await page.getByLabel('Search').fill('zzzz'); await expect(page.getByText('No destinations match those filters')).toBeVisible();
  await page.getByLabel('Search').fill(''); await page.getByRole('button', { name: 'Map' }).click(); await expect(page.getByTestId('map')).toBeVisible(); await expect(page.locator('.leaflet-interactive').first()).toBeVisible();
});

test('5. destination details open and show responsible info', async ({ page }) => {
  await page.goto('/explore'); await page.getByRole('link', { name: /Coorg.*View details/ }).first().click();
  await expect(page).toHaveURL('/explore/coorg'); await expect(page.getByRole('heading', { level: 1, name: 'Coorg' })).toBeVisible();
  await expect(page.getByText('Best time to visit')).toBeVisible(); await expect(page.getByText('Travel responsibly')).toBeVisible(); await expect(page.getByTestId('map')).toBeVisible();
});

test('5b. Gokarna has more stays, nearby highlights and local experiences', async ({ page }) => {
  await page.goto('/explore/gokarna');
  await expect(page.getByRole('heading', { name: 'Places to see around Gokarna' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Om Beach' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Homestays in Gokarna' })).toBeVisible();
  await expect(page.locator('section[aria-labelledby="local-stays"] article')).toHaveCount(4);
  await expect(page.getByRole('heading', { name: 'Experiences in Gokarna' })).toBeVisible();
  await expect(page.locator('section[aria-labelledby="local-experiences"] article')).toHaveCount(3);
});

test('5c. destination photo gallery shows credits and supports keyboard close', async ({ page }) => {
  await page.goto('/explore/gokarna');
  const openGallery = page.getByRole('button', { name: 'View all 3 photos' });
  await openGallery.click();
  const dialog = page.getByRole('dialog', { name: 'Gokarna photo gallery' });
  await expect(dialog).toContainText('Gokarna coastline');
  await expect(dialog).toContainText('1 / 3');
  await page.getByRole('button', { name: 'Next photo' }).click();
  await expect(dialog).toContainText('Kudle Beach in Gokarna');
  await expect(dialog).toContainText('Photo: Devender Goyal');
  await expect(dialog.getByRole('link', { name: 'Image source' })).toHaveAttribute('href', 'https://commons.wikimedia.org/wiki/File:Strawberry_Farms,_Kudle_Beach,_Gokarna_03.jpg');
  await expect(dialog.getByRole('link', { name: 'CC BY-SA 4.0' })).toHaveAttribute('href', 'https://creativecommons.org/licenses/by-sa/4.0/');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(openGallery).toBeFocused();
});

test('6+7. registration validates, creates account, then logout and login work', async ({ page, problems }) => {
  await page.goto('/register'); await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Enter your name')).toBeVisible(); await expect(page.getByText('Enter a valid email address')).toBeVisible();
  await page.getByLabel('Full name').fill('Asha Rao'); const email = `asha${Date.now()}@example.com`; await page.getByLabel('Email').fill(email); await page.getByLabel('Password').fill('short'); await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Use at least 8 characters')).toBeVisible();
  await page.getByLabel('Password').fill('Monsoon2026'); await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL('/dashboard'); await expect(page.getByRole('heading', { name: 'Hello, Asha' })).toBeVisible();
  await page.reload(); await expect(page.getByRole('heading', { name: 'Hello, Asha' })).toBeVisible(); // session persists
  await page.getByRole('button', { name: /Asha/ }).click(); await page.getByRole('menuitem', { name: 'Log out' }).click(); await expect(page).toHaveURL('/');
  await page.goto('/login'); await page.getByLabel('Email').fill(email); await page.getByLabel('Password').fill('wrong-pass1'); await page.getByRole('button', { name: 'Log in' }).click(); await expect(page.getByRole('alert')).toContainText('Incorrect email or password');
  await page.getByLabel('Password').fill('Monsoon2026'); await page.getByRole('button', { name: 'Log in' }).click(); await expect(page).toHaveURL('/dashboard');
  // duplicate registration is refused
  await page.getByRole('button', { name: /Asha/ }).click(); await page.getByRole('menuitem', { name: 'Log out' }).click();
  await page.goto('/register'); await page.getByLabel('Full name').fill('Asha Rao'); await page.getByLabel('Email').fill(email); await page.getByLabel('Password').fill('Monsoon2026'); await page.getByRole('button', { name: 'Create account' }).click(); await expect(page.getByRole('alert')).toContainText('already exists');
  // The wrong-password login (401) and duplicate registration (409) above are deliberate; Chrome logs them. Anything else is a failure.
  expect(problems).toEqual([expect.stringContaining('401'), expect.stringContaining('409')]); problems.length = 0;
});

test('8. protected routes: anonymous, tourist and host are kept out of admin; API enforces it too', async ({ page }) => {
  await page.goto('/dashboard/bookings'); await expect(page).toHaveURL('/login');
  await page.goto('/admin'); await expect(page).toHaveURL('/login');
  await login(page, TOURIST); await page.goto('/admin'); await expect(page).toHaveURL('/dashboard'); await page.goto('/business'); await expect(page).toHaveURL('/dashboard');
  expect((await page.request.get('/api/admin/users')).status()).toBe(403);
  expect((await page.request.get('/api/business/listings')).status()).toBe(403);
  await page.request.post('/api/auth/logout'); expect((await page.request.get('/api/admin/users')).status()).toBe(401);
  // role cannot be escalated at registration
  const r = await page.request.post('/api/auth/register', { data: { email: `x${Date.now()}@e.com`, password: 'Abcdefg1', full_name: 'Mal Ice', role: 'admin' } }); expect(r.status()).toBe(400);
});

test('9. homestay booking: validation, request, host accepts, tourist sees status, overlap blocked', async ({ page, browser }) => {
  await login(page, TOURIST);
  await page.goto('/homestays?destination=gokarna'); await page.getByRole('link', { name: /Coastal Cottage/ }).first().click();
  await page.getByRole('button', { name: 'Request to book' }).click(); await expect(page.getByText('Choose a start date')).toBeVisible();
  await page.getByLabel('Check-in').fill(future(60)); await page.getByLabel('Check-out').fill(future(60)); await page.getByRole('button', { name: 'Request to book' }).click(); await expect(page.getByText('Check-out must be after check-in')).toBeVisible();
  await page.getByLabel('Check-out').fill(future(63)); await page.getByLabel('Guests').fill('9'); await page.getByRole('button', { name: 'Request to book' }).click(); await expect(page.getByText(/Between 1 and 4 guests/)).toBeVisible();
  await page.getByLabel('Guests').fill('2'); await expect(page.getByText('₹9,600')).toBeVisible(); // 3 nights × 3200
  await page.getByRole('button', { name: 'Request to book' }).click();
  await expect(page).toHaveURL(/\/dashboard\/bookings\//); await expect(page.getByText('pending').first()).toBeVisible();
  const url = page.url();
  // host responds
  const hctx = await browser.newContext({ baseURL: 'http://localhost:5180' }); const hp = await hctx.newPage();
  await hp.route('https://tile.openstreetmap.org/**', r => r.abort());
  await login(hp, 'host3@demo.localloop.test'); await hp.goto('/business/requests');
  await expect(hp.getByText('Coastal Cottage (Demo)')).toBeVisible(); await hp.getByRole('button', { name: 'Accept' }).first().click(); await expect(hp.getByText('Request accepted.')).toBeVisible();
  // tourist sees the new status and can confirm
  await page.goto(url); await expect(page.getByText('accepted').first()).toBeVisible(); await page.getByRole('button', { name: 'Confirm booking' }).click(); await expect(page.getByText('Booking confirmed.')).toBeVisible();
  // overlapping dates now blocked on the listing page
  await page.goto('/homestays?destination=gokarna'); await page.getByRole('link', { name: /Coastal Cottage/ }).first().click();
  await expect(page.getByRole('button', { name: 'Request to book' })).toBeVisible();
  await page.getByLabel('Check-in').fill(future(61)); await page.getByLabel('Check-out').fill(future(64)); await page.getByRole('button', { name: 'Request to book' }).click(); await expect(page.getByText('Those dates are already held')).toBeVisible();
  // cancellation
  await page.goto(url); page.once('dialog', d => d.accept()); await page.getByRole('button', { name: 'Cancel booking' }).click(); await expect(page.getByText('Booking cancelled.')).toBeVisible();
  await hctx.close();
});

test('10. guide booking request and host rejection', async ({ page, browser }) => {
  await login(page, TOURIST); await page.goto('/guides'); await page.getByRole('link', { name: 'Demo Guide — Hampi' }).first().click();
  await page.getByLabel('From', { exact: true }).fill(future(10)); await page.getByLabel('To', { exact: true }).fill(future(12)); await expect(page.getByText('₹7,500')).toBeVisible(); // 3 days × 2500
  await page.getByRole('button', { name: 'Request to book' }).click(); await expect(page).toHaveURL(/\/dashboard\/bookings\//);
  const hctx = await browser.newContext({ baseURL: 'http://localhost:5180' }); const hp = await hctx.newPage(); await login(hp, 'host2@demo.localloop.test'); await hp.goto('/business/requests');
  await hp.getByRole('button', { name: 'Decline' }).first().click(); await expect(hp.getByText('Request declined.')).toBeVisible();
  await page.reload(); await expect(page.getByText('rejected').first()).toBeVisible(); await expect(page.getByRole('button', { name: 'Cancel booking' })).toHaveCount(0); await hctx.close();
});

test('10b. experience booking enforces capacity and weekday', async ({ page }) => {
  await login(page, TOURIST); await page.goto('/experiences'); await page.getByRole('link', { name: /Estate Coffee Walk/ }).first().click();
  await page.getByLabel('Date').fill(future(15)); await page.getByLabel('Guests').fill('11'); await page.getByRole('button', { name: 'Request to book' }).click(); await expect(page.getByText(/Between 1 and 10/)).toBeVisible();
  await page.getByLabel('Guests').fill('2'); await page.getByRole('button', { name: 'Request to book' }).click(); await expect(page).toHaveURL(/\/dashboard\/bookings\//);
});

test('11. business owner manages listings (create, validate, edit, appears after admin approval, delete)', async ({ page, browser }) => {
  await login(page, HOST); await page.goto('/business/listings/new');
  await page.getByRole('button', { name: 'Submit listing' }).click(); await expect(page.getByText('Choose a destination')).toBeVisible(); await expect(page.getByText(/Enter a title/)).toBeVisible();
  await page.getByLabel('Destination').selectOption({ label: 'Mysuru' }); await page.getByLabel('Title').fill('Palace Road Stay E2E'); await page.getByLabel('Description').fill('A quiet two-room stay a short walk from the palace.'); await page.getByLabel(/Price/).fill('2750'); await page.getByLabel('Wi-Fi').check();
  await page.getByRole('button', { name: 'Submit listing' }).click(); await expect(page).toHaveURL('/business/listings'); await expect(page.getByText('Palace Road Stay E2E')).toBeVisible();
  // pending: not public
  expect((await (await page.request.get('/api/homestays?search=Palace Road')).json()).items).toHaveLength(0);
  // edit
  await page.getByRole('listitem').filter({ hasText: 'Palace Road Stay E2E' }).getByRole('link', { name: 'Edit' }).click(); await page.getByLabel(/Price/).fill('2900'); await page.getByRole('button', { name: 'Save changes' }).click(); await expect(page.getByText('Listing updated.')).toBeVisible();
  // admin approves
  const actx = await browser.newContext({ baseURL: 'http://localhost:5180' }); const ap = await actx.newPage(); await login(ap, ADMIN); await ap.goto('/admin/homestays');
  await ap.getByRole('row').filter({ hasText: 'Palace Road Stay E2E' }).getByRole('button', { name: 'Approve' }).click(); await expect(ap.getByText('Listing approved.')).toBeVisible();
  const pub = (await (await page.request.get('/api/homestays?search=Palace Road')).json()).items; expect(pub).toHaveLength(1); expect(pub[0].price_per_night).toBe(2900);
  page.once('dialog', d => d.accept()); await page.goto('/business/listings'); await page.getByRole('button', { name: 'Delete Palace Road Stay E2E' }).click(); await expect(page.getByText('Listing deleted.')).toBeVisible(); await actx.close();
});

test('11b. a host cannot edit or read another host’s listing', async ({ page }) => {
  await login(page, HOST);
  const other = (await (await page.request.get('/api/homestays?destination=hampi')).json()).items[0];
  expect((await page.request.get(`/api/business/listings/homestay/${other.id}`)).status()).toBe(404);
  expect((await page.request.delete(`/api/business/listings/homestay/${other.id}`)).status()).toBe(404);
});

test('13. admin approves a community submission; it stays hidden until then; submitter is notified', async ({ page, browser }) => {
  await login(page, TOURIST); await page.goto('/hidden-gems');
  await page.getByRole('button', { name: 'Submit for review' }).click(); await expect(page.getByText('Give it a name')).toBeVisible(); await expect(page.getByText(/at least 20 characters/)).toBeVisible();
  await page.getByLabel('Name').fill('Quiet Lakeshore E2E'); await page.getByLabel('District').fill('Hassan'); await page.getByLabel('Description').fill('A calm lakeshore with a small temple and a morning market.'); await page.getByRole('button', { name: 'Submit for review' }).click();
  await expect(page.getByText(/stay private until an admin/)).toBeVisible();
  expect(await page.locator('body').innerText()).not.toContain('Quiet Lakeshore E2E');
  const actx = await browser.newContext({ baseURL: 'http://localhost:5180' }); const ap = await actx.newPage(); await login(ap, ADMIN); await ap.goto('/admin/submissions');
  await ap.getByRole('listitem').filter({ hasText: 'Quiet Lakeshore E2E' }).getByRole('button', { name: 'Approve' }).click(); await expect(ap.getByText('Submission approved.')).toBeVisible();
  await page.goto('/hidden-gems'); await expect(page.getByRole('heading', { name: 'Quiet Lakeshore E2E' })).toBeVisible();
  await page.goto('/dashboard/notifications'); await expect(page.getByText('Your submission was approved')).toBeVisible(); await actx.close();
});

test('13b. image upload accepts a real PNG and rejects a disguised file', async ({ page }) => {
  await login(page, TOURIST);
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  const ok = await page.request.post('/api/uploads', { multipart: { file: { name: 'a.png', mimeType: 'image/png', buffer: png } } }); expect(ok.status()).toBe(201);
  const bad = await page.request.post('/api/uploads', { multipart: { file: { name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('<svg onload=alert(1)>') } } }); expect(bad.status()).toBe(400);
  const big = await page.request.post('/api/uploads', { multipart: { file: { name: 'b.png', mimeType: 'image/png', buffer: Buffer.concat([png, Buffer.alloc(3 * 1024 * 1024)]) } } }); expect(big.status()).toBe(413);
});

test('14. review only for completed booking; moderation gates visibility; rating averages', async ({ page, browser }) => {
  await login(page, TOURIST); await page.goto('/dashboard/bookings');
  await page.getByRole('link', { name: /Kodava Cooking Class/ }).click(); await expect(page.getByText('completed').first()).toBeVisible();
  await page.getByRole('button', { name: 'Write a review' }).click(); await page.getByRole('button', { name: 'Submit review' }).click(); await expect(page.getByText('Write at least 10 characters.')).toBeVisible();
  await page.getByLabel('Your review').fill('A warm, well-run class. We learned a lot.'); await page.getByRole('button', { name: 'Submit review' }).click(); await expect(page.getByText(/after moderation/)).toBeVisible(); await expect(page.getByText('You have reviewed this booking.')).toBeVisible();
  const eid = (await (await page.request.get('/api/experiences?search=Kodava')).json()).items[0].id;
  expect((await (await page.request.get(`/api/experiences/${eid}`)).json()).reviews).toHaveLength(0);
  const actx = await browser.newContext({ baseURL: 'http://localhost:5180' }); const ap = await actx.newPage(); await login(ap, ADMIN); await ap.goto('/admin/reviews'); await ap.getByRole('button', { name: 'Approve' }).first().click(); await expect(ap.getByText('Review approved.')).toBeVisible();
  const e = await (await page.request.get(`/api/experiences/${eid}`)).json(); expect(e.reviews).toHaveLength(1); expect(Number(e.avg_rating)).toBe(5);
  // not-yet-completed booking cannot be reviewed via API
  const pend = (await (await page.request.get('/api/bookings')).json()).items.find((b: any) => b.status !== 'completed');
  if (pend) expect((await page.request.post('/api/reviews', { data: { booking_id: pend.id, rating: 5, body: 'I never stayed here at all.' } })).status()).toBe(403);
  await actx.close();
});

test('15. responsive navigation on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 }); await page.goto('/');
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
  const btn = page.getByRole('button', { name: 'Open menu' }); await btn.click(); await expect(page.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('navigation', { name: 'Mobile' }).getByRole('link', { name: 'Homestays' }).click(); await expect(page).toHaveURL('/homestays'); await expect(page.getByRole('navigation', { name: 'Mobile' })).toBeHidden();
  for (const p of ['/', '/explore', '/homestays', '/planner', '/hidden-gems']) { await page.goto(p); expect(await noOverflow(page), `overflow on ${p}`).toBe(true); }
  for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }, { width: 768, height: 900 }, { width: 390, height: 844 }, { width: 360, height: 780 }]) {
    await page.setViewportSize(vp);
    await page.goto('/');
    expect(await noOverflow(page), `overflow at ${vp.width}px`).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/'); await page.screenshot({ path: 'e2e/screens/home-mobile.png', fullPage: true });
});

test('16. form validation: login, contact, planner', async ({ page }) => {
  await page.goto('/login'); await page.getByRole('button', { name: 'Log in' }).click(); await expect(page.getByText('Enter a valid email address')).toBeVisible(); await expect(page.getByText('Enter your password')).toBeVisible();
  await page.goto('/contact'); await page.getByRole('button', { name: 'Send message' }).click(); await expect(page.getByText('Enter your name')).toBeVisible(); await expect(page.getByText('Write at least 10 characters')).toBeVisible();
  await page.goto('/planner'); await page.getByText('nature', { exact: true }).click(); await page.getByRole('button', { name: 'Build itinerary' }).click(); await expect(page.getByText('Pick at least one interest.')).toBeVisible();
});

test('planner builds an itinerary from real data, honours budget, and saves for logged-in users', async ({ page }) => {
  await login(page, TOURIST); await page.goto('/planner');
  await page.getByLabel('Destination').selectOption('coorg'); await page.getByLabel('Days').fill('2'); await page.getByLabel('Budget in ₹ (optional)').fill('1000'); await page.getByText('food', { exact: true }).click();
  await page.getByRole('button', { name: 'Build itinerary' }).click(); await expect(page.getByRole('heading', { name: '2-day itinerary' })).toBeVisible(); await expect(page.getByText('over budget')).toBeVisible(); await expect(page.getByText(/Travel times between destinations are not calculated/)).toBeVisible();
  await page.getByRole('button', { name: 'Save itinerary' }).click(); await expect(page.getByText('Itinerary saved to My trip plans.')).toBeVisible(); await page.goto('/dashboard/trips'); await expect(page.getByText(/Coorg · 2 days/)).toBeVisible();
});

test('wishlist save/unsave and forgot-password reset flow', async ({ page }) => {
  await page.goto('/explore'); await page.getByRole('button', { name: /Save Coorg/ }).click(); await expect(page).toHaveURL('/login');
  await login(page, TOURIST); await page.goto('/explore'); await page.getByRole('button', { name: /Save Coorg/ }).click(); await expect(page.getByText('Saved Coorg.')).toBeVisible();
  await page.goto('/dashboard/wishlist'); await expect(page.getByRole('link', { name: 'Coorg' })).toBeVisible();
  await page.request.post('/api/auth/logout'); await page.goto('/forgot-password'); await page.getByLabel('Email').fill(TOURIST); await page.getByRole('button', { name: 'Send reset link' }).click();
  await page.getByLabel('New password').fill('Newpass2026'); await page.getByRole('button', { name: 'Set new password' }).click(); await expect(page.getByText('Password updated.').first()).toBeVisible();
  await page.goto('/login'); await page.getByLabel('Email').fill(TOURIST); await page.getByLabel('Password').fill('Newpass2026'); await page.getByRole('button', { name: 'Log in' }).click(); await expect(page).toHaveURL('/dashboard');
});

test('accessibility: axe finds no serious or critical issues on key pages', async ({ page }) => {
  for (const p of ['/', '/explore', '/homestays', '/login', '/register', '/planner', '/hidden-gems']) {
    await page.goto(p); await page.waitForLoadState('networkidle');
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    const bad = r.violations.filter(v => ['serious', 'critical'].includes(v.impact ?? '')).map(v => `${p}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target}`);
    expect(bad).toEqual([]);
  }
});

test('screenshots of key pages', async ({ page }) => {
  for (const [p, n] of [['/explore', 'explore'], ['/homestays', 'homestays'], ['/hidden-gems', 'hidden-gems'], ['/planner', 'planner']] as const) { await page.goto(p); await page.waitForLoadState('networkidle'); await page.screenshot({ path: `e2e/screens/${n}.png`, fullPage: true }); }
});
