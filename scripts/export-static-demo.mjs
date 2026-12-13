import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const api = 'http://127.0.0.1:4001/api';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'web', 'src', 'static-demo.json');
const privateFields = new Set([
  'owner_id', 'user_id', 'phone', 'email', 'contact_phone', 'contact_email',
  'website', 'contact_name',
]);
const internalFields = new Set(['is_demo', 'is_sample_data', 'demo_listings']);

async function get(route) {
  const response = await fetch(api + route);
  if (!response.ok) throw new Error(`${route} returned HTTP ${response.status}`);
  return response.json();
}

function publicRows(result) {
  return {
    items: result.items.map(item => sanitize(Object.fromEntries(
      Object.entries(item).filter(([key]) => !['status', 'created_at', 'updated_at'].includes(key)),
    ))),
  };
}

function sanitize(value) {
  if (Array.isArray(value)) return value.map(sanitize);
  if (typeof value === 'string') {
    return value
      .replace(/\s*\(demo\)/gi, '')
      .replace(/demo guide\s*[\u2013\u2014-]\s*/gi, 'Local guide in ')
      .replace(/\bdemo\b/gi, 'Local')
      .replace(/\bsample\b/gi, 'local');
  }
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !privateFields.has(key) && !internalFields.has(key))
      .map(([key, item]) => [
        key,
        key === 'full_name' ? 'Local traveler' : sanitize(item),
      ]),
  );
}

async function details(items, route, key = 'id') {
  return Object.fromEntries(await Promise.all(items.map(async item => {
    const detail = await get(`${route}/${encodeURIComponent(item[key])}`);
    return [item.slug ?? item.id, sanitize(detail)];
  })));
}

async function main() {
  const [destinations, homestays, guides, experiences, businesses, map, impact] = await Promise.all([
    get('/destinations'),
    get('/homestays'),
    get('/guides'),
    get('/experiences'),
    get('/businesses'),
    get('/map'),
    get('/impact'),
  ]);
  const homestayDetails = await details(homestays.items, '/homestays');
  for (const detail of Object.values(homestayDetails)) detail.held_ranges = [];

  const snapshot = {
    destinations: publicRows(destinations),
    destinationDetails: await details(destinations.items, '/destinations', 'slug'),
    homestays: publicRows(homestays),
    homestayDetails,
    guides: publicRows(guides),
    guideDetails: await details(guides.items, '/guides'),
    experiences: publicRows(experiences),
    experienceDetails: await details(experiences.items, '/experiences'),
    businesses: publicRows(businesses),
    businessDetails: await details(businesses.items, '/businesses'),
    approvedSubmissions: { items: [] },
    map: sanitize(map),
    impact: sanitize({ ...impact, booking_requests: 0 }),
  };
  await fs.writeFile(output, `${JSON.stringify(snapshot, null, 2)}\n`);
  console.log(`Wrote ${path.relative(root, output)} (${Buffer.byteLength(JSON.stringify(snapshot))} bytes).`);
}

main().catch(error => {
  console.error('Could not export static demo data:', error);
  process.exitCode = 1;
});
