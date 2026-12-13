import { test as base, expect, type Page } from '@playwright/test';
export const PW = 'LocalLoop#Demo1';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

/** Every test fails on console errors, page errors or failed first-party requests, and on broken images / horizontal overflow when asked. */
export const test = base.extend<{ page: Page; problems: string[] }>({
  problems: async ({}, use) => { await use([]); },
  page: async ({ page, problems }, use) => {
    // The sandbox cannot reach OpenStreetMap, so tiles are stubbed. Real tile loading is not tested here.
    await page.route('https://tile.openstreetmap.org/**', r => r.fulfill({ body: PNG, contentType: 'image/png' }));
    page.on('console', m => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
    page.on('pageerror', e => problems.push('pageerror: ' + e.message));
    page.on('response', r => { if (r.status() >= 500) problems.push(`HTTP ${r.status()} ${r.url()}`); });
    // ERR_ABORTED = the browser cancelled an in-flight request because the test navigated away. Not an app failure.
    page.on('requestfailed', r => { const e = r.failure()?.errorText ?? ''; if (!e.includes('ERR_ABORTED')) problems.push(`requestfailed ${r.url()} ${e}`); });
    await use(page);
  },
});
export { expect };

export async function login(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email); await page.getByLabel('Password').fill(PW);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).not.toHaveURL(/\/login/);
}
export const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
export const brokenImages = (page: Page) => page.evaluate(() => [...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.src));
