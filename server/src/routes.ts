import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { q, pool } from './db/pool.js';
import {
  COOKIE, cookieOpts, signToken, requireAuth, wrap, parse, HttpError, notify, uuid, isoDate, today, daysBetween, ratingCols,
} from './lib.js';

export const router = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: process.env.NODE_ENV === 'test' ? 10000 : 30, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many attempts. Try again in a few minutes.' } });

// ---------- Auth ----------
const password = z.string().min(8, 'Use at least 8 characters').max(100).regex(/[A-Za-z]/, 'Include a letter').regex(/[0-9]/, 'Include a number');
const publicUser = 'id, email, full_name, role, phone, avatar_url';

router.post('/auth/register', authLimiter, wrap(async (req, res) => {
  const b = parse(z.object({
    email: z.string().trim().toLowerCase().email('Enter a valid email'),
    password, full_name: z.string().trim().min(2, 'Enter your name').max(100),
    role: z.enum(['tourist', 'business_owner']).default('tourist'), // admin can never be self-registered
  }), req.body);
  const [exists] = await q('select 1 from profiles where email=$1', [b.email]);
  if (exists) throw new HttpError(409, 'An account with this email already exists.');
  const [u] = await q(`insert into profiles(email,password_hash,full_name,role) values($1,$2,$3,$4) returning ${publicUser}`,
    [b.email, await bcrypt.hash(b.password, 10), b.full_name, b.role]);
  res.cookie(COOKIE, signToken(u.id), cookieOpts).status(201).json({ user: u });
}));

router.post('/auth/login', authLimiter, wrap(async (req, res) => {
  const b = parse(z.object({ email: z.string().trim().toLowerCase(), password: z.string().min(1) }), req.body);
  const [u] = await q('select *, password_hash from profiles where email=$1', [b.email]);
  const ok = u && u.is_active && await bcrypt.compare(b.password, u.password_hash);
  if (!ok) throw new HttpError(401, 'Incorrect email or password.');
  res.cookie(COOKIE, signToken(u.id), cookieOpts).json({ user: { id: u.id, email: u.email, full_name: u.full_name, role: u.role, phone: u.phone, avatar_url: u.avatar_url } });
}));
router.post('/auth/logout', (_req, res) => { res.clearCookie(COOKIE, { path: '/' }).json({ ok: true }); });
router.get('/auth/me', (req, res) => res.json({ user: req.user ?? null }));

// Password reset: no email service is configured, so in development the token is returned
// in the response; in production it must be delivered by email (see docs/SETUP.md).
router.post('/auth/forgot', authLimiter, wrap(async (req, res) => {
  const { email } = parse(z.object({ email: z.string().trim().toLowerCase().email() }), req.body);
  const token = crypto.randomBytes(24).toString('hex');
  const rows = await q('update profiles set reset_token_hash=$2, reset_token_expires=now()+interval \'1 hour\' where email=$1 returning id',
    [email, crypto.createHash('sha256').update(token).digest('hex')]);
  const body: Record<string, unknown> = { ok: true, message: 'If that email is registered, a reset link has been sent.' };
  if (rows.length && process.env.NODE_ENV !== 'production') body.devResetToken = token;
  res.json(body);
}));
router.post('/auth/reset', authLimiter, wrap(async (req, res) => {
  const b = parse(z.object({ token: z.string().min(10), password }), req.body);
  const rows = await q('update profiles set password_hash=$2, reset_token_hash=null, reset_token_expires=null where reset_token_hash=$1 and reset_token_expires>now() returning id',
    [crypto.createHash('sha256').update(b.token).digest('hex'), await bcrypt.hash(b.password, 10)]);
  if (!rows.length) throw new HttpError(400, 'This reset link is invalid or has expired.');
  res.json({ ok: true });
}));

router.patch('/me', requireAuth, wrap(async (req, res) => {
  const b = parse(z.object({ full_name: z.string().trim().min(2).max(100), phone: z.string().regex(/^[0-9+\-\s]{7,20}$/, 'Enter a valid phone number').optional().or(z.literal('')) }), req.body);
  const [u] = await q(`update profiles set full_name=$2, phone=nullif($3,'') where id=$1 returning ${publicUser}`, [req.user!.id, b.full_name, b.phone ?? '']);
  res.json({ user: u });
}));

// ---------- Public discovery ----------
router.get('/destinations', wrap(async (req, res) => {
  const f = parse(z.object({
    search: z.string().max(80).optional(), category: z.string().max(30).optional(), district: z.string().max(60).optional(),
    sort: z.enum(['popular', 'name']).default('popular'), hidden: z.enum(['true', 'false']).optional(),
  }), req.query);
  const rows = await q(`select d.*, (select url from destination_images i where i.destination_id=d.id order by sort_order limit 1) as image_url,
      (select alt from destination_images i where i.destination_id=d.id order by sort_order limit 1) as image_alt
    from destinations d where d.status='published'
      and ($1::text is null or d.name ilike '%'||$1||'%' or d.district ilike '%'||$1||'%' or d.tagline ilike '%'||$1||'%')
      and ($2::text is null or d.category=$2) and ($3::text is null or d.district=$3)
      and ($4::boolean is null or d.is_hidden_gem=$4)
    order by ${f.sort === 'name' ? 'd.name' : 'd.popularity desc, d.name'}`,
    [f.search ?? null, f.category ?? null, f.district ?? null, f.hidden ?? null]);
  res.json({ items: rows });
}));
router.get('/destinations/:slug', wrap(async (req, res) => {
  const [d] = await q(`select * from destinations where slug=$1 and status='published'`, [req.params.slug]);
  if (!d) throw new HttpError(404, 'Destination not found.');
  const images = await q('select url, alt, credit from destination_images where destination_id=$1 order by sort_order', [d.id]);
  const [homestays, guides, experiences] = await Promise.all([
    q(`select h.id,h.title,h.price_per_night,h.max_guests,h.bedrooms,h.image_url,h.image_alt,h.is_demo,
        d.name as destination_name,d.slug as destination_slug,d.district,
        (select array_agg(amenity order by amenity) from homestay_amenities a where a.homestay_id=h.id) as amenities,
        ${ratingCols('homestay_id', 'h')}
      from homestays h join destinations d on d.id=h.destination_id
      where h.destination_id=$1 and h.status='published' order by h.price_per_night`, [d.id]),
    q(`select g.*,d.name as destination_name,d.slug as destination_slug,${ratingCols('guide_id', 'g')}
      from guides g join destinations d on d.id=g.destination_id
      where g.destination_id=$1 and g.status='published'`, [d.id]),
    q(`select e.*,d.name as destination_name,d.slug as destination_slug,${ratingCols('experience_id', 'e')}
      from experiences e join destinations d on d.id=e.destination_id
      where e.destination_id=$1 and e.status='published'`, [d.id]),
  ]);
  res.json({ ...d, images, homestays, guides, experiences });
}));

router.get('/homestays', wrap(async (req, res) => {
  const f = parse(z.object({
    destination: z.string().max(60).optional(), minPrice: z.coerce.number().int().min(0).optional(), maxPrice: z.coerce.number().int().min(0).optional(),
    guests: z.coerce.number().int().min(1).max(30).optional(), checkIn: isoDate.optional(), checkOut: isoDate.optional(),
    search: z.string().max(80).optional(), sort: z.enum(['price_asc', 'price_desc', 'rating']).default('price_asc'),
  }), req.query);
  const order = { price_asc: 'h.price_per_night asc', price_desc: 'h.price_per_night desc', rating: 'avg_rating desc nulls last' }[f.sort];
  const rows = await q(`select h.*, d.name as destination_name, d.slug as destination_slug, d.district,
      (select array_agg(amenity order by amenity) from homestay_amenities a where a.homestay_id=h.id) as amenities,
      ${ratingCols('homestay_id', 'h')},
      case when $6::date is null or $7::date is null then null else not exists (
        select 1 from bookings b where b.homestay_id=h.id and b.status in ('accepted','confirmed') and daterange(b.start_date,b.end_date,'[)') && daterange($6::date,$7::date,'[)')) end as available
    from homestays h join destinations d on d.id=h.destination_id
    where h.status='published' and ($1::text is null or d.slug=$1)
      and ($2::int is null or h.price_per_night>=$2) and ($3::int is null or h.price_per_night<=$3)
      and ($4::int is null or h.max_guests>=$4)
      and ($5::text is null or h.title ilike '%'||$5||'%' or d.name ilike '%'||$5||'%')
    order by ${order}`, [f.destination ?? null, f.minPrice ?? null, f.maxPrice ?? null, f.guests ?? null, f.search ?? null, f.checkIn ?? null, f.checkOut ?? null]);
  res.json({ items: rows });
}));
router.get('/homestays/:id', wrap(async (req, res) => {
  const id = parse(uuid, req.params.id);
  const [h] = await q(`select h.*, d.name as destination_name, d.slug as destination_slug, d.district,
      (select array_agg(amenity order by amenity) from homestay_amenities a where a.homestay_id=h.id) as amenities, ${ratingCols('homestay_id', 'h')}
    from homestays h join destinations d on d.id=h.destination_id where h.id=$1 and h.status='published'`, [id]);
  if (!h) throw new HttpError(404, 'Homestay not found.');
  const reviews = await q(`select r.rating, r.body, r.created_at, p.full_name from reviews r join profiles p on p.id=r.author_id where r.homestay_id=$1 and r.status='approved' order by r.created_at desc`, [id]);
  // Only date ranges are exposed, never who booked.
  const held = await q(`select start_date, end_date from bookings where homestay_id=$1 and status in ('accepted','confirmed') and end_date>=current_date`, [id]);
  res.json({ ...h, reviews, held_ranges: held });
}));

router.get('/guides', wrap(async (req, res) => {
  const f = parse(z.object({ destination: z.string().max(60).optional(), language: z.string().max(30).optional(), search: z.string().max(80).optional(), date: isoDate.optional() }), req.query);
  const rows = await q(`select g.id,g.display_name,g.bio,g.languages,g.specializations,g.years_experience,g.price_per_day,g.verification,g.is_demo,
      d.name as destination_name, d.slug as destination_slug, ${ratingCols('guide_id', 'g')}
    from guides g join destinations d on d.id=g.destination_id
    where g.status='published' and ($1::text is null or d.slug=$1) and ($2::text is null or $2=any(g.languages))
      and ($3::text is null or g.display_name ilike '%'||$3||'%' or d.name ilike '%'||$3||'%')
      and ($4::date is null or exists (select 1 from guide_availability a where a.guide_id=g.id and a.day=$4))
    order by g.years_experience desc`, [f.destination ?? null, f.language ?? null, f.search ?? null, f.date ?? null]);
  res.json({ items: rows });
}));
router.get('/guides/:id', wrap(async (req, res) => {
  const id = parse(uuid, req.params.id);
  const [g] = await q(`select g.id,g.display_name,g.bio,g.languages,g.specializations,g.years_experience,g.price_per_day,g.verification,g.is_demo,
      d.name as destination_name, d.slug as destination_slug, ${ratingCols('guide_id', 'g')}
    from guides g join destinations d on d.id=g.destination_id where g.id=$1 and g.status='published'`, [id]);
  if (!g) throw new HttpError(404, 'Guide not found.');
  const reviews = await q(`select r.rating, r.body, r.created_at, p.full_name from reviews r join profiles p on p.id=r.author_id where r.guide_id=$1 and r.status='approved' order by r.created_at desc`, [id]);
  const avail = await q(`select to_char(day,'YYYY-MM-DD') as day from guide_availability where guide_id=$1 and day>=current_date order by day limit 200`, [id]);
  res.json({ ...g, reviews, available_days: avail.map(a => a.day) });
}));

router.get('/experiences', wrap(async (req, res) => {
  const f = parse(z.object({ destination: z.string().max(60).optional(), category: z.string().max(30).optional(), search: z.string().max(80).optional() }), req.query);
  const rows = await q(`select e.*, d.name as destination_name, d.slug as destination_slug, ${ratingCols('experience_id', 'e')}
    from experiences e join destinations d on d.id=e.destination_id
    where e.status='published' and ($1::text is null or d.slug=$1) and ($2::text is null or e.category=$2)
      and ($3::text is null or e.title ilike '%'||$3||'%' or d.name ilike '%'||$3||'%')
    order by e.price_per_person`, [f.destination ?? null, f.category ?? null, f.search ?? null]);
  res.json({ items: rows });
}));
router.get('/experiences/:id', wrap(async (req, res) => {
  const id = parse(uuid, req.params.id);
  const [e] = await q(`select e.*, d.name as destination_name, d.slug as destination_slug, ${ratingCols('experience_id', 'e')}
    from experiences e join destinations d on d.id=e.destination_id where e.id=$1 and e.status='published'`, [id]);
  if (!e) throw new HttpError(404, 'Experience not found.');
  const reviews = await q(`select r.rating, r.body, r.created_at, p.full_name from reviews r join profiles p on p.id=r.author_id where r.experience_id=$1 and r.status='approved' order by r.created_at desc`, [id]);
  res.json({ ...e, reviews });
}));

router.get('/businesses', wrap(async (req, res) => {
  const f = parse(z.object({ category: z.string().max(30).optional(), destination: z.string().max(60).optional() }), req.query);
  const rows = await q(`select b.id,b.name,b.category,b.description,b.address,b.verification,b.is_demo,d.name as destination_name
    from local_businesses b join destinations d on d.id=b.destination_id
    where b.status='published' and ($1::text is null or b.category::text=$1) and ($2::text is null or d.slug=$2) order by b.name`, [f.category ?? null, f.destination ?? null]);
  res.json({ items: rows });
}));
router.get('/businesses/:id', wrap(async (req, res) => {
  const id = parse(uuid, req.params.id);
  const [b] = await q(`select b.*, d.name as destination_name from local_businesses b join destinations d on d.id=b.destination_id where b.id=$1 and b.status='published'`, [id]);
  if (!b) throw new HttpError(404, 'Business not found.');
  res.json(b);
}));

router.get('/map', wrap(async (_req, res) => {
  const [destinations, homestays, experiences] = await Promise.all([
    q(`select id, slug, name as title, lat, lng, category, 'destination' as kind from destinations where status='published'`),
    q(`select h.id, h.title, h.lat, h.lng, h.price_per_night, 'homestay' as kind from homestays h where status='published' and lat is not null`),
    q(`select e.id, e.title, d.lat, d.lng, e.price_per_person, 'experience' as kind from experiences e join destinations d on d.id=e.destination_id where e.status='published'`),
  ]);
  res.json({ note: 'Positions are approximate area centres, not exact property addresses.', destinations, homestays, experiences });
}));

// Aggregates computed from the database. Nothing is invented.
router.get('/impact', wrap(async (_req, res) => {
  const [s] = await q(`select
    (select count(*)::int from local_businesses where status='published') as businesses,
    (select count(*)::int from guides where status='published') as guides,
    (select count(*)::int from destinations where status='published') as destinations,
    (select count(*)::int from destinations where status='published' and is_hidden_gem) as hidden_gems,
    (select count(*)::int from bookings) as booking_requests,
    (select count(*)::int from local_businesses where status='published' and is_demo) + (select count(*)::int from guides where status='published' and is_demo) as demo_listings`);
  res.json({ ...s, is_sample_data: s.demo_listings > 0 });
}));

// ---------- Bookings ----------
const bookingInput = z.discriminatedUnion('type', [
  z.object({ type: z.literal('homestay'), homestay_id: uuid, start_date: isoDate, end_date: isoDate, guests: z.number().int().min(1).max(30), note: z.string().max(500).optional() }),
  z.object({ type: z.literal('guide'), guide_id: uuid, start_date: isoDate, end_date: isoDate, guests: z.number().int().min(1).max(30), note: z.string().max(500).optional() }),
  z.object({ type: z.literal('experience'), experience_id: uuid, start_date: isoDate, guests: z.number().int().min(1).max(30), note: z.string().max(500).optional() }),
]);

router.post('/bookings', requireAuth, wrap(async (req, res) => {
  const b = parse(bookingInput, req.body);
  const me = req.user!;
  if (b.start_date < today()) throw new HttpError(400, 'Start date cannot be in the past.');
  let providerId: string, total: number, end = 'end_date' in b ? b.end_date : b.start_date, title: string;

  if (b.type === 'homestay') {
    const [h] = await q(`select * from homestays where id=$1 and status='published'`, [b.homestay_id]);
    if (!h) throw new HttpError(404, 'Homestay not found.');
    const nights = daysBetween(b.start_date, b.end_date);
    if (nights < 1) throw new HttpError(400, 'Check-out must be after check-in.');
    if (nights > 30) throw new HttpError(400, 'Stays are limited to 30 nights per request.');
    if (b.guests > h.max_guests) throw new HttpError(400, `This homestay hosts up to ${h.max_guests} guests.`);
    const [clash] = await q(`select 1 from bookings where homestay_id=$1 and status in ('accepted','confirmed') and daterange(start_date,end_date,'[)') && daterange($2::date,$3::date,'[)')`, [h.id, b.start_date, b.end_date]);
    if (clash) throw new HttpError(409, 'These dates are already held by another stay. Try different dates.');
    providerId = h.owner_id; total = nights * h.price_per_night; title = h.title;
  } else if (b.type === 'guide') {
    const [g] = await q(`select * from guides where id=$1 and status='published'`, [b.guide_id]);
    if (!g) throw new HttpError(404, 'Guide not found.');
    const days = daysBetween(b.start_date, b.end_date) + 1;
    if (days < 1 || days > 14) throw new HttpError(400, 'Choose between 1 and 14 days.');
    const [{ n }] = await q<{ n: number }>(`select count(*)::int n from guide_availability where guide_id=$1 and day between $2 and $3`, [g.id, b.start_date, b.end_date]);
    if (n !== days) throw new HttpError(409, 'The guide is not available on every selected day.');
    providerId = g.owner_id; total = days * g.price_per_day; title = g.display_name;
  } else {
    const [e] = await q(`select * from experiences where id=$1 and status='published'`, [b.experience_id]);
    if (!e) throw new HttpError(404, 'Experience not found.');
    const dow = new Date(b.start_date + 'T00:00:00Z').getUTCDay();
    if (!e.available_days.includes(dow)) throw new HttpError(409, 'This experience does not run on the selected day.');
    const [{ taken }] = await q<{ taken: number }>(`select coalesce(sum(guests),0)::int taken from bookings where experience_id=$1 and start_date=$2 and status in ('pending','accepted','confirmed')`, [e.id, b.start_date]);
    if (taken + b.guests > e.capacity) throw new HttpError(409, `Only ${Math.max(0, e.capacity - taken)} places left on this date.`);
    providerId = e.owner_id; total = b.guests * e.price_per_person; title = e.title;
  }
  if (providerId === me.id) throw new HttpError(403, 'You cannot book your own listing.');

  const client = await pool.connect();
  try {
    await client.query('begin');
    const { rows: [bk] } = await client.query(
      `insert into bookings(type,tourist_id,provider_id,homestay_id,guide_id,experience_id,start_date,end_date,guests,note,total_estimate)
       values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning *`,
      [b.type, me.id, providerId, (b as any).homestay_id ?? null, (b as any).guide_id ?? null, (b as any).experience_id ?? null, b.start_date, end, b.guests, b.note ?? null, total]);
    await client.query('insert into booking_status_history(booking_id,from_status,to_status,changed_by) values($1,null,$2,$3)', [bk.id, 'pending', me.id]);
    await client.query('commit');
    await notify(providerId, 'booking_request', 'New booking request', `${me.full_name} requested ${title}.`, '/dashboard/requests');
    await notify(me.id, 'booking_submitted', 'Request sent', `Your request for ${title} is waiting for the host.`, `/dashboard/bookings/${bk.id}`);
    res.status(201).json(bk);
  } catch (e) { await client.query('rollback'); throw e; } finally { client.release(); }
}));

const bookingSelect = `select b.*, coalesce(h.title, g.display_name, e.title) as title, coalesce(hd.name, gd.name, ed.name) as destination_name,
    tp.full_name as tourist_name, pp.full_name as provider_name,
    exists(select 1 from reviews r where r.booking_id=b.id) as has_review
  from bookings b
  left join homestays h on h.id=b.homestay_id left join destinations hd on hd.id=h.destination_id
  left join guides g on g.id=b.guide_id left join destinations gd on gd.id=g.destination_id
  left join experiences e on e.id=b.experience_id left join destinations ed on ed.id=e.destination_id
  join profiles tp on tp.id=b.tourist_id join profiles pp on pp.id=b.provider_id`;

router.get('/bookings', requireAuth, wrap(async (req, res) => {
  const scope = req.query.as === 'provider' ? 'b.provider_id' : 'b.tourist_id';
  res.json({ items: await q(`${bookingSelect} where ${scope}=$1 order by b.created_at desc`, [req.user!.id]) });
}));
router.get('/bookings/:id', requireAuth, wrap(async (req, res) => {
  const id = parse(uuid, req.params.id);
  const [b] = await q(`${bookingSelect} where b.id=$1 and (b.tourist_id=$2 or b.provider_id=$2 or $3)`, [id, req.user!.id, req.user!.role === 'admin']);
  if (!b) throw new HttpError(404, 'Booking not found.'); // same response whether it exists or not
  const history = await q('select from_status,to_status,changed_at from booking_status_history where booking_id=$1 order by id', [id]);
  res.json({ ...b, history });
}));

const ACTOR_RULES: Record<string, { from: string[]; to: string[] }> = {
  provider: { from: ['pending', 'confirmed'], to: ['accepted', 'rejected', 'completed'] },
  tourist: { from: ['pending', 'accepted', 'confirmed'], to: ['confirmed', 'cancelled'] },
};
router.post('/bookings/:id/status', requireAuth, wrap(async (req, res) => {
  const id = parse(uuid, req.params.id);
  const { status } = parse(z.object({ status: z.enum(['accepted', 'rejected', 'confirmed', 'cancelled', 'completed']) }), req.body);
  const [b] = await q('select * from bookings where id=$1', [id]);
  const me = req.user!;
  const isTourist = b?.tourist_id === me.id, isProvider = b?.provider_id === me.id, isAdmin = me.role === 'admin';
  if (!b || !(isTourist || isProvider || isAdmin)) throw new HttpError(404, 'Booking not found.');
  const allowed = isAdmin || (isProvider && ACTOR_RULES.provider.from.includes(b.status) && ACTOR_RULES.provider.to.includes(status))
    || (isTourist && ACTOR_RULES.tourist.from.includes(b.status) && ACTOR_RULES.tourist.to.includes(status));
  // providers may also cancel confirmed/accepted bookings they cannot honour
  const providerCancel = isProvider && status === 'cancelled' && ['accepted', 'confirmed'].includes(b.status);
  if (!allowed && !providerCancel) throw new HttpError(403, `You cannot change a ${b.status} booking to ${status}.`);
  try {
    const client = await pool.connect();
    try {
      await client.query('begin');
      await client.query('update bookings set status=$2 where id=$1', [id, status]);
      await client.query('insert into booking_status_history(booking_id,from_status,to_status,changed_by) values($1,$2,$3,$4)', [id, b.status, status, me.id]);
      await client.query('commit');
    } catch (e) { await client.query('rollback'); throw e; } finally { client.release(); }
  } catch (e: any) {
    if (e.code === '23P01') throw new HttpError(409, 'Those dates were just taken by another accepted stay.');
    if (e.code === '23514') throw new HttpError(409, e.message.replace(/^.*?: /, ''));
    throw e;
  }
  const label = { accepted: 'accepted', rejected: 'declined', confirmed: 'confirmed', cancelled: 'cancelled', completed: 'marked complete' }[status];
  const counterpart = me.id === b.tourist_id ? b.provider_id : b.tourist_id;
  await notify(counterpart, `booking_${status}`, `Booking ${label}`, `A booking was ${label}.`, me.id === b.tourist_id ? '/dashboard/requests' : `/dashboard/bookings/${id}`);
  res.json({ ok: true, status });
}));

// ---------- Reviews ----------
router.post('/reviews', requireAuth, wrap(async (req, res) => {
  const b = parse(z.object({ booking_id: uuid, rating: z.number().int().min(1).max(5), body: z.string().trim().min(10, 'Write at least 10 characters').max(1500) }), req.body);
  try {
    const [r] = await q(`insert into reviews(booking_id,author_id,rating,body) values($1,$2,$3,$4) returning id, status`, [b.booking_id, req.user!.id, b.rating, b.body]);
    res.status(201).json({ ...r, message: 'Thanks. Your review will appear after moderation.' });
  } catch (e: any) {
    if (e.code === '23505') throw new HttpError(409, 'You have already reviewed this booking.');
    if (e.code === '23514') throw new HttpError(403, e.message.replace(/^.*?: /, ''));
    if (e.code === '23503') throw new HttpError(404, 'Booking not found.');
    throw e;
  }
}));
router.get('/reviews/mine', requireAuth, wrap(async (req, res) => {
  res.json({ items: await q(`select r.id, r.rating, r.body, r.status, r.created_at, coalesce(h.title,g.display_name,e.title) as title from reviews r
    left join homestays h on h.id=r.homestay_id left join guides g on g.id=r.guide_id left join experiences e on e.id=r.experience_id where r.author_id=$1 order by r.created_at desc`, [req.user!.id]) });
}));

// ---------- Wishlist ----------
const wishItem = z.object({ item_type: z.enum(['destination', 'homestay', 'experience', 'guide']), item_id: uuid });
router.get('/wishlist', requireAuth, wrap(async (req, res) => {
  res.json({ items: await q(`select wi.item_type, wi.item_id,
      coalesce(d.name, h.title, e.title, g.display_name) as label, d.slug
    from wishlists w join wishlist_items wi on wi.wishlist_id=w.id
    left join destinations d on wi.item_type='destination' and d.id=wi.item_id
    left join homestays h on wi.item_type='homestay' and h.id=wi.item_id
    left join experiences e on wi.item_type='experience' and e.id=wi.item_id
    left join guides g on wi.item_type='guide' and g.id=wi.item_id
    where w.user_id=$1 order by wi.added_at desc`, [req.user!.id]) });
}));
router.post('/wishlist', requireAuth, wrap(async (req, res) => {
  const b = parse(wishItem, req.body);
  const [w] = await q(`insert into wishlists(user_id) values($1) on conflict(user_id) do update set user_id=excluded.user_id returning id`, [req.user!.id]);
  await q('insert into wishlist_items(wishlist_id,item_type,item_id) values($1,$2,$3) on conflict do nothing', [w.id, b.item_type, b.item_id]);
  res.status(201).json({ ok: true });
}));
router.delete('/wishlist', requireAuth, wrap(async (req, res) => {
  const b = parse(wishItem, req.body);
  await q('delete from wishlist_items where item_type=$2 and item_id=$3 and wishlist_id=(select id from wishlists where user_id=$1)', [req.user!.id, b.item_type, b.item_id]);
  res.json({ ok: true });
}));

// ---------- Notifications ----------
router.get('/notifications', requireAuth, wrap(async (req, res) => {
  const items = await q('select * from notifications where user_id=$1 order by created_at desc limit 50', [req.user!.id]);
  res.json({ items, unread: items.filter(i => !i.read_at).length });
}));
router.post('/notifications/read', requireAuth, wrap(async (req, res) => {
  await q('update notifications set read_at=now() where user_id=$1 and read_at is null', [req.user!.id]);
  res.json({ ok: true });
}));

// ---------- Community submissions ----------
router.post('/submissions', requireAuth, wrap(async (req, res) => {
  const b = parse(z.object({
    kind: z.enum(['hidden_gem', 'experience', 'cultural_event', 'recommendation']),
    title: z.string().trim().min(3).max(120), district: z.string().trim().min(2).max(60),
    description: z.string().trim().min(20, 'Describe the place in at least 20 characters').max(2000),
    best_season: z.string().max(60).optional(), responsible_note: z.string().max(500).optional(),
    image_url: z.string().regex(/^\/uploads\/[a-f0-9]{32}\.(jpg|png|webp)$/, 'Upload an image first').optional(),
  }), req.body);
  const [s] = await q(`insert into community_submissions(submitter_id,kind,title,district,description,best_season,responsible_note,image_url) values($1,$2,$3,$4,$5,$6,$7,$8) returning id,status`,
    [req.user!.id, b.kind, b.title, b.district, b.description, b.best_season ?? null, b.responsible_note ?? null, b.image_url ?? null]);
  res.status(201).json({ ...s, message: 'Submitted. It will stay private until an admin reviews it.' });
}));
router.get('/submissions/mine', requireAuth, wrap(async (req, res) => {
  res.json({ items: await q('select id,kind,title,district,status,moderator_note,created_at from community_submissions where submitter_id=$1 order by created_at desc', [req.user!.id]) });
}));
router.get('/submissions/approved', wrap(async (_req, res) => {
  res.json({ items: await q(`select id,kind,title,district,description,best_season,responsible_note,image_url from community_submissions where status='approved' order by decided_at desc`) });
}));

// ---------- Trip planner (deterministic, uses real listings only) ----------
const INTEREST_CATS: Record<string, string[]> = {
  nature: ['nature', 'wildlife'], adventure: ['adventure'], food: [], culture: ['culture', 'spiritual'], history: ['heritage'],
  photography: ['heritage', 'nature', 'coast'], family: ['nature', 'coast'], relaxation: ['coast', 'nature'],
};
const INTEREST_EXP: Record<string, string[]> = {
  food: ['cooking', 'food'], culture: ['craft', 'pottery', 'performing_arts', 'village_walk'], nature: ['plantation', 'nature_walk'],
  history: ['village_walk'], adventure: ['nature_walk'], photography: ['village_walk', 'nature_walk'], family: ['plantation', 'pottery'], relaxation: ['plantation'],
};
router.post('/planner', wrap(async (req, res) => {
  const b = parse(z.object({
    destination: z.string().max(60).optional(), days: z.number().int().min(1).max(14), travellers: z.number().int().min(1).max(30),
    budget: z.number().int().min(1000).max(5000000).optional(),
    interests: z.array(z.enum(['nature', 'adventure', 'food', 'culture', 'history', 'photography', 'family', 'relaxation'])).min(1, 'Pick at least one interest').max(8),
    style: z.enum(['budget', 'comfort', 'immersive']).default('comfort'),
  }), req.body);
  const cats = [...new Set(b.interests.flatMap(i => INTEREST_CATS[i]))];
  const expCats = [...new Set(b.interests.flatMap(i => INTEREST_EXP[i]))];
  // Without a chosen destination, choose the best-matching ones (max 3) and sequence by proximity (west to east is not claimed; we sort by latitude only to keep the order stable).
  let dests = await q(`select * from destinations where status='published' and ($1::text is null or slug=$1) and (cardinality($2::text[])=0 or category=any($2) or $1::text is not null) order by popularity desc`, [b.destination ?? null, cats]);
  if (!b.destination) dests = dests.slice(0, Math.min(3, b.days));
  if (!dests.length) throw new HttpError(404, 'No destinations match those interests yet.');
  const ids = dests.map(d => d.id);
  const exps = await q(`select e.*, d.name as destination_name from experiences e join destinations d on d.id=e.destination_id where e.status='published' and e.destination_id=any($1) order by (e.category=any($2)) desc, e.price_per_person`, [ids, expCats]);
  const stays = await q(`select h.*, d.name as destination_name from homestays h join destinations d on d.id=h.destination_id where h.status='published' and h.destination_id=any($1) and h.max_guests>=$2 order by h.price_per_night`, [ids, Math.min(b.travellers, 30)]);
  const nightlyRooms = Math.ceil(b.travellers / 4);
  const pickStay = (destId: string) => {
    const list = stays.filter(s => s.destination_id === destId);
    if (!list.length) return null;
    return b.style === 'budget' ? list[0] : b.style === 'immersive' ? list[Math.floor(list.length / 2)] : list[list.length - 1];
  };
  const plan: any[] = []; let cost = 0;
  const perDest = Math.max(1, Math.floor(b.days / dests.length));
  let day = 1;
  dests.forEach((d, di) => {
    const span = di === dests.length - 1 ? b.days - day + 1 : perDest;
    const stay = pickStay(d.id);
    const dExps = exps.filter(e => e.destination_id === d.id);
    for (let k = 0; k < span && day <= b.days; k++, day++) {
      const items: any[] = [{ type: 'destination', id: d.id, label: `Explore ${d.name}`, cost: 0 }];
      const e = dExps[k % Math.max(dExps.length, 1)];
      if (e) { const c = e.price_per_person * b.travellers; items.push({ type: 'experience', id: e.id, label: e.title, cost: c }); cost += c; }
      if (stay) { const c = stay.price_per_night * nightlyRooms; items.push({ type: 'homestay', id: stay.id, label: `Stay: ${stay.title}`, cost: c }); cost += c; }
      plan.push({ day, destination: d.name, lat: Number(d.lat), lng: Number(d.lng), items });
    }
  });
  const notes = ['Costs are estimates from listed prices only (stay rooms assume 4 guests each). Availability is not checked; request bookings to confirm.',
    'Travel times between destinations are not calculated. Check road conditions locally.'];
  if (b.budget && cost > b.budget) notes.unshift(`Estimated ${cost.toLocaleString('en-IN')} exceeds your budget of ${b.budget.toLocaleString('en-IN')}. Try the budget style or fewer days.`);
  res.json({ days: plan, estimated_cost: cost, within_budget: b.budget ? cost <= b.budget : null, notes, destinations: dests.map(d => ({ id: d.id, slug: d.slug, name: d.name, lat: Number(d.lat), lng: Number(d.lng) })) });
}));

router.post('/trip-plans', requireAuth, wrap(async (req, res) => {
  const b = parse(z.object({ title: z.string().trim().min(2).max(100), days: z.number().int().min(1).max(14), travellers: z.number().int().min(1).max(30), budget: z.number().int().positive().optional(),
    interests: z.array(z.string().max(20)).max(8), style: z.string().max(20).optional(), estimated_cost: z.number().int().min(0), destination_id: uuid.optional(),
    items: z.array(z.object({ day: z.number().int().min(1).max(14), type: z.enum(['destination', 'experience', 'homestay', 'guide']), id: uuid, label: z.string().max(200), cost: z.number().int().min(0) })).max(100) }), req.body);
  const client = await pool.connect();
  try {
    await client.query('begin');
    const { rows: [p] } = await client.query(`insert into trip_plans(user_id,title,destination_id,days,travellers,budget,interests,travel_style,estimated_cost) values($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id`,
      [req.user!.id, b.title, b.destination_id ?? null, b.days, b.travellers, b.budget ?? null, b.interests, b.style ?? null, b.estimated_cost]);
    let pos = 0;
    for (const it of b.items) await client.query('insert into trip_plan_items(plan_id,day_number,position,item_type,item_id,label,estimated_cost) values($1,$2,$3,$4,$5,$6,$7)', [p.id, it.day, pos++, it.type, it.id, it.label, it.cost]);
    await client.query('commit');
    res.status(201).json({ id: p.id });
  } catch (e) { await client.query('rollback'); throw e; } finally { client.release(); }
}));
router.get('/trip-plans', requireAuth, wrap(async (req, res) => {
  const plans = await q('select * from trip_plans where user_id=$1 order by created_at desc', [req.user!.id]);
  for (const p of plans) p.items = await q('select day_number, item_type, label, estimated_cost from trip_plan_items where plan_id=$1 order by day_number, position', [p.id]);
  res.json({ items: plans });
}));
router.delete('/trip-plans/:id', requireAuth, wrap(async (req, res) => {
  await q('delete from trip_plans where id=$1 and user_id=$2', [parse(uuid, req.params.id), req.user!.id]);
  res.json({ ok: true });
}));

// ---------- Uploads (type + size + content validated) ----------
const uploadDir = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } });
const sniff = (b: Buffer) => b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ? 'jpg'
  : b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? 'png'
  : b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP' ? 'webp' : null;
router.post('/uploads', requireAuth, upload.single('file'), wrap(async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Choose an image to upload.');
  const ext = sniff(req.file.buffer); // trust file content, never the client-supplied name or MIME type
  if (!ext) throw new HttpError(400, 'Only JPG, PNG or WebP images are allowed.');
  const name = `${crypto.randomBytes(16).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(uploadDir, name), req.file.buffer);
  res.status(201).json({ url: `/uploads/${name}` });
}));
