import { Router } from 'express';
import { z } from 'zod';
import { q } from './db/pool.js';
import { requireRole, wrap, parse, HttpError, notify, uuid } from './lib.js';

// ================= Business owner =================
export const biz = Router();
biz.use(requireRole('business_owner', 'admin'));

const kinds = { homestay: 'homestays', guide: 'guides', experience: 'experiences' } as const;
const kindParam = z.enum(['homestay', 'guide', 'experience']);

const common = { destination_id: uuid };
const schemas = {
  homestay: z.object({ ...common, title: z.string().trim().min(3).max(100), description: z.string().trim().min(20).max(2000),
    price_per_night: z.number().int().min(100).max(200000), max_guests: z.number().int().min(1).max(30), bedrooms: z.number().int().min(0).max(30).default(1),
    amenities: z.array(z.string().trim().min(2).max(60)).max(20).default([]), image_url: z.string().regex(/^\/uploads\/[a-f0-9]{32}\.(jpg|png|webp)$/).optional() }),
  guide: z.object({ ...common, display_name: z.string().trim().min(3).max(100), bio: z.string().trim().min(20).max(2000),
    languages: z.array(z.string().trim().min(2).max(30)).min(1).max(10), specializations: z.array(z.string().trim().min(2).max(40)).max(10).default([]),
    years_experience: z.number().int().min(0).max(60), price_per_day: z.number().int().min(100).max(100000) }),
  experience: z.object({ ...common, title: z.string().trim().min(3).max(100), provider_name: z.string().trim().min(2).max(100), description: z.string().trim().min(20).max(2000),
    category: z.enum(['plantation', 'cooking', 'pottery', 'village_walk', 'food', 'craft', 'performing_arts', 'nature_walk']),
    price_per_person: z.number().int().min(0).max(100000), duration_hours: z.number().min(0.5).max(24), capacity: z.number().int().min(1).max(200),
    available_days: z.array(z.number().int().min(0).max(6)).min(1).default([0, 1, 2, 3, 4, 5, 6]) }),
};

biz.get('/listings', wrap(async (req, res) => {
  const me = req.user!.id;
  const [homestays, guides, experiences, businesses] = await Promise.all([
    q('select id,title,price_per_night,status,destination_id from homestays where owner_id=$1 order by created_at desc', [me]),
    q('select id,display_name as title,price_per_day,status,verification,destination_id from guides where owner_id=$1 order by created_at desc', [me]),
    q('select id,title,price_per_person,status,destination_id from experiences where owner_id=$1 order by created_at desc', [me]),
    q('select id,name,category,status,verification from local_businesses where owner_id=$1 order by created_at desc', [me]),
  ]);
  res.json({ homestays, guides, experiences, businesses });
}));

biz.post('/listings/:kind', wrap(async (req, res) => {
  const kind = parse(kindParam, req.params.kind); const me = req.user!.id;
  const b: any = parse(schemas[kind], req.body);
  // New listings always start as 'pending' and need admin approval before they are public.
  if (kind === 'homestay') {
    const [d] = await q('select lat,lng from destinations where id=$1', [b.destination_id]);
    if (!d) throw new HttpError(400, 'Choose a valid destination.');
    const [r] = await q(`insert into homestays(owner_id,destination_id,title,description,price_per_night,max_guests,bedrooms,image_url,lat,lng,status) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'pending') returning id`,
      [me, b.destination_id, b.title, b.description, b.price_per_night, b.max_guests, b.bedrooms, b.image_url ?? null, d.lat, d.lng]);
    for (const a of b.amenities) await q('insert into homestay_amenities values($1,$2) on conflict do nothing', [r.id, a]);
    return res.status(201).json(r);
  }
  if (kind === 'guide') {
    const [r] = await q(`insert into guides(owner_id,destination_id,display_name,bio,languages,specializations,years_experience,price_per_day,status) values($1,$2,$3,$4,$5,$6,$7,$8,'pending') returning id`,
      [me, b.destination_id, b.display_name, b.bio, b.languages, b.specializations, b.years_experience, b.price_per_day]);
    await q(`insert into guide_availability select $1, d::date from generate_series(current_date, current_date+90, '1 day') d`, [r.id]);
    return res.status(201).json(r);
  }
  const [r] = await q(`insert into experiences(owner_id,destination_id,provider_name,title,description,category,price_per_person,duration_hours,capacity,available_days,status) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'pending') returning id`,
    [me, b.destination_id, b.provider_name, b.title, b.description, b.category, b.price_per_person, b.duration_hours, b.capacity, b.available_days]);
  res.status(201).json(r);
}));

biz.get('/listings/:kind/:id', wrap(async (req, res) => {
  const kind = parse(kindParam, req.params.kind); const id = parse(uuid, req.params.id);
  const [r] = await q(`select * from ${kinds[kind]} where id=$1 and owner_id=$2`, [id, req.user!.id]);
  if (!r) throw new HttpError(404, 'Listing not found.');
  if (kind === 'homestay') r.amenities = (await q('select amenity from homestay_amenities where homestay_id=$1', [id])).map(a => a.amenity);
  res.json(r);
}));

biz.put('/listings/:kind/:id', wrap(async (req, res) => {
  const kind = parse(kindParam, req.params.kind); const id = parse(uuid, req.params.id); const me = req.user!.id;
  const b: any = parse(schemas[kind], req.body);
  let rows: any[];
  if (kind === 'homestay') {
    rows = await q(`update homestays set destination_id=$3,title=$4,description=$5,price_per_night=$6,max_guests=$7,bedrooms=$8,image_url=coalesce($9,image_url) where id=$1 and owner_id=$2 returning id`,
      [id, me, b.destination_id, b.title, b.description, b.price_per_night, b.max_guests, b.bedrooms, b.image_url ?? null]);
    if (rows.length) { await q('delete from homestay_amenities where homestay_id=$1', [id]); for (const a of b.amenities) await q('insert into homestay_amenities values($1,$2) on conflict do nothing', [id, a]); }
  } else if (kind === 'guide') {
    rows = await q(`update guides set destination_id=$3,display_name=$4,bio=$5,languages=$6,specializations=$7,years_experience=$8,price_per_day=$9 where id=$1 and owner_id=$2 returning id`,
      [id, me, b.destination_id, b.display_name, b.bio, b.languages, b.specializations, b.years_experience, b.price_per_day]);
  } else {
    rows = await q(`update experiences set destination_id=$3,title=$4,provider_name=$5,description=$6,category=$7,price_per_person=$8,duration_hours=$9,capacity=$10,available_days=$11 where id=$1 and owner_id=$2 returning id`,
      [id, me, b.destination_id, b.title, b.provider_name, b.description, b.category, b.price_per_person, b.duration_hours, b.capacity, b.available_days]);
  }
  if (!rows.length) throw new HttpError(404, 'Listing not found.');
  res.json({ ok: true });
}));

biz.delete('/listings/:kind/:id', wrap(async (req, res) => {
  const kind = parse(kindParam, req.params.kind); const id = parse(uuid, req.params.id);
  // Ownership first: a non-owner learns nothing about the listing (same 404 as "does not exist").
  const [mine] = await q(`select id from ${kinds[kind]} where id=$1 and owner_id=$2`, [id, req.user!.id]);
  if (!mine) throw new HttpError(404, 'Listing not found.');
  const [open] = await q(`select 1 from bookings where ${kind}_id=$1 and status in ('pending','accepted','confirmed')`, [id]);
  if (open) throw new HttpError(409, 'This listing has open bookings. Resolve them before removing it.');
  try { await q(`delete from ${kinds[kind]} where id=$1 and owner_id=$2`, [id, req.user!.id]); }
  catch (e: any) { if (e.code === '23503') throw new HttpError(409, 'This listing has booking history and cannot be deleted.'); throw e; }
  res.json({ ok: true });
}));

biz.post('/businesses', wrap(async (req, res) => {
  const b = parse(z.object({ destination_id: uuid, name: z.string().trim().min(3).max(100),
    category: z.enum(['food', 'handicrafts', 'art_culture', 'local_shopping', 'traditional_activities', 'tourism_services']),
    description: z.string().trim().min(20).max(2000), contact_phone: z.string().regex(/^[0-9+\-\s]{7,20}$/).optional().or(z.literal('')),
    contact_email: z.string().email().optional().or(z.literal('')), address: z.string().max(200).optional() }), req.body);
  const [r] = await q(`insert into local_businesses(owner_id,destination_id,name,category,description,contact_phone,contact_email,address,status) values($1,$2,$3,$4,$5,nullif($6,''),nullif($7,''),$8,'pending') returning id`,
    [req.user!.id, b.destination_id, b.name, b.category, b.description, b.contact_phone ?? '', b.contact_email ?? '', b.address ?? null]);
  res.status(201).json(r);
}));

biz.post('/verification', wrap(async (req, res) => {
  const b = parse(z.object({ business_id: uuid.optional(), guide_id: uuid.optional(), document_note: z.string().trim().min(5).max(500) })
    .refine(v => !!v.business_id !== !!v.guide_id, 'Choose a business or a guide profile'), req.body);
  const own = b.business_id ? await q('select 1 from local_businesses where id=$1 and owner_id=$2', [b.business_id, req.user!.id])
    : await q('select 1 from guides where id=$1 and owner_id=$2', [b.guide_id, req.user!.id]);
  if (!own.length) throw new HttpError(404, 'Profile not found.');
  await q('insert into business_verifications(owner_id,business_id,guide_id,document_note) values($1,$2,$3,$4)', [req.user!.id, b.business_id ?? null, b.guide_id ?? null, b.document_note]);
  await q(`update ${b.business_id ? 'local_businesses' : 'guides'} set verification='pending' where id=$1`, [b.business_id ?? b.guide_id]);
  res.status(201).json({ ok: true });
}));

biz.get('/reviews', wrap(async (req, res) => {
  res.json({ items: await q(`select r.id,r.rating,r.body,r.status,r.created_at,coalesce(h.title,g.display_name,e.title) as title, p.full_name
    from reviews r left join homestays h on h.id=r.homestay_id left join guides g on g.id=r.guide_id left join experiences e on e.id=r.experience_id join profiles p on p.id=r.author_id
    where r.status='approved' and (h.owner_id=$1 or g.owner_id=$1 or e.owner_id=$1) order by r.created_at desc`, [req.user!.id]) });
}));

// Real analytics computed from this owner's bookings only.
biz.get('/analytics', wrap(async (req, res) => {
  const me = req.user!.id;
  const [totals] = await q(`select count(*)::int as total,
    count(*) filter (where status='pending')::int as pending, count(*) filter (where status in ('accepted','confirmed'))::int as active,
    count(*) filter (where status='completed')::int as completed, count(*) filter (where status in ('rejected','cancelled'))::int as declined,
    coalesce(sum(total_estimate) filter (where status='completed'),0)::int as completed_value from bookings where provider_id=$1`, [me]);
  const byMonth = await q(`select to_char(date_trunc('month',created_at),'Mon YYYY') as month, count(*)::int as requests from bookings where provider_id=$1 group by date_trunc('month',created_at) order by date_trunc('month',created_at)`, [me]);
  res.json({ ...totals, by_month: byMonth });
}));

biz.get('/calendar', wrap(async (req, res) => {
  res.json({ items: await q(`select b.id,b.type,b.start_date::text,b.end_date::text,b.status,b.guests,coalesce(h.title,g.display_name,e.title) as title
    from bookings b left join homestays h on h.id=b.homestay_id left join guides g on g.id=b.guide_id left join experiences e on e.id=b.experience_id
    where b.provider_id=$1 and b.status in ('pending','accepted','confirmed','completed') order by b.start_date`, [req.user!.id]) });
}));

// ================= Admin =================
export const admin = Router();
admin.use(requireRole('admin'));

admin.get('/overview', wrap(async (_req, res) => {
  const [s] = await q(`select
    (select count(*)::int from profiles) users,
    (select count(*)::int from profiles where role='business_owner') owners,
    (select count(*)::int from community_submissions where status='pending') pending_submissions,
    (select count(*)::int from reviews where status='pending') pending_reviews,
    ((select count(*) from homestays where status='pending')+(select count(*) from guides where status='pending')+(select count(*) from experiences where status='pending')+(select count(*) from local_businesses where status='pending'))::int pending_listings,
    (select count(*)::int from business_verifications where status='pending') pending_verifications,
    (select count(*)::int from bookings) bookings`);
  res.json(s);
}));

admin.get('/users', wrap(async (_req, res) => {
  res.json({ items: await q('select id,email,full_name,role,is_active,created_at from profiles order by created_at desc') });
}));
admin.patch('/users/:id', wrap(async (req, res) => {
  const id = parse(uuid, req.params.id);
  const b = parse(z.object({ is_active: z.boolean().optional(), role: z.enum(['tourist', 'business_owner', 'admin']).optional() }), req.body);
  if (id === req.user!.id) throw new HttpError(400, 'You cannot change your own role or status.');
  await q('update profiles set is_active=coalesce($2,is_active), role=coalesce($3,role) where id=$1', [id, b.is_active ?? null, b.role ?? null]);
  res.json({ ok: true });
}));

const tables = { homestays: 'title', guides: 'display_name', experiences: 'title', businesses: 'name' } as const;
const tableName = { homestays: 'homestays', guides: 'guides', experiences: 'experiences', businesses: 'local_businesses' } as const;
admin.get('/listings/:type', wrap(async (req, res) => {
  const t = parse(z.enum(['homestays', 'guides', 'experiences', 'businesses']), req.params.type);
  res.json({ items: await q(`select x.id, x.${tables[t]} as title, x.status, x.is_demo, x.created_at, p.full_name as owner_name from ${tableName[t]} x join profiles p on p.id=x.owner_id order by (x.status='pending') desc, x.created_at desc`) });
}));
admin.post('/listings/:type/:id/status', wrap(async (req, res) => {
  const t = parse(z.enum(['homestays', 'guides', 'experiences', 'businesses']), req.params.type);
  const id = parse(uuid, req.params.id);
  const { status } = parse(z.object({ status: z.enum(['published', 'rejected', 'pending']) }), req.body);
  const [r] = await q(`update ${tableName[t]} set status=$2 where id=$1 returning owner_id`, [id, status]);
  if (!r) throw new HttpError(404, 'Listing not found.');
  await notify(r.owner_id, 'listing_' + status, `Listing ${status === 'published' ? 'approved' : status}`, undefined, '/business/listings');
  res.json({ ok: true });
}));

admin.get('/verifications', wrap(async (_req, res) => {
  res.json({ items: await q(`select v.*, p.full_name as owner_name, coalesce(b.name, g.display_name) as subject from business_verifications v join profiles p on p.id=v.owner_id
    left join local_businesses b on b.id=v.business_id left join guides g on g.id=v.guide_id order by (v.status='pending') desc, v.created_at desc`) });
}));
admin.post('/verifications/:id', wrap(async (req, res) => {
  const id = parse(uuid, req.params.id);
  const b = parse(z.object({ status: z.enum(['verified', 'rejected']), review_note: z.string().max(500).optional() }), req.body);
  const [v] = await q('update business_verifications set status=$2, review_note=$3, reviewed_by=$4, reviewed_at=now() where id=$1 returning *', [id, b.status, b.review_note ?? null, req.user!.id]);
  if (!v) throw new HttpError(404, 'Request not found.');
  await q(`update ${v.business_id ? 'local_businesses' : 'guides'} set verification=$2 where id=$1`, [v.business_id ?? v.guide_id, b.status]);
  await notify(v.owner_id, 'verification_' + b.status, `Verification ${b.status}`, b.review_note);
  res.json({ ok: true });
}));

admin.get('/submissions', wrap(async (_req, res) => {
  res.json({ items: await q(`select s.*, p.full_name as submitter_name from community_submissions s join profiles p on p.id=s.submitter_id order by (s.status='pending') desc, s.created_at desc`) });
}));
admin.post('/submissions/:id', wrap(async (req, res) => {
  const id = parse(uuid, req.params.id);
  const b = parse(z.object({ status: z.enum(['approved', 'rejected']), moderator_note: z.string().max(500).optional() }), req.body);
  const [s] = await q(`update community_submissions set status=$2, moderator_note=$3, moderator_id=$4, decided_at=now() where id=$1 and status='pending' returning *`, [id, b.status, b.moderator_note ?? null, req.user!.id]);
  if (!s) throw new HttpError(404, 'Submission not found or already reviewed.');
  await notify(s.submitter_id, 'submission_' + b.status, b.status === 'approved' ? 'Your submission was approved' : 'Your submission was not approved', s.title, '/dashboard/submissions');
  res.json({ ok: true });
}));

admin.get('/reviews', wrap(async (_req, res) => {
  res.json({ items: await q(`select r.id,r.rating,r.body,r.status,r.created_at,p.full_name,coalesce(h.title,g.display_name,e.title) as title from reviews r join profiles p on p.id=r.author_id
    left join homestays h on h.id=r.homestay_id left join guides g on g.id=r.guide_id left join experiences e on e.id=r.experience_id order by (r.status='pending') desc, r.created_at desc`) });
}));
admin.post('/reviews/:id', wrap(async (req, res) => {
  const { status } = parse(z.object({ status: z.enum(['approved', 'rejected']) }), req.body);
  const rows = await q('update reviews set status=$2 where id=$1 returning id', [parse(uuid, req.params.id), status]);
  if (!rows.length) throw new HttpError(404, 'Review not found.');
  res.json({ ok: true });
}));

admin.get('/bookings', wrap(async (_req, res) => {
  res.json({ items: await q(`select b.id,b.type,b.status,b.start_date::text,b.end_date::text,b.total_estimate,tp.full_name as tourist_name,pp.full_name as provider_name
    from bookings b join profiles tp on tp.id=b.tourist_id join profiles pp on pp.id=b.provider_id order by b.created_at desc limit 200`) });
}));

admin.get('/reports', wrap(async (_req, res) => {
  const byStatus = await q('select status, count(*)::int as n from bookings group by status order by n desc');
  const byType = await q('select type, count(*)::int as n from bookings group by type order by n desc');
  const byDistrict = await q(`select d.district, count(*)::int as n from bookings b
    left join homestays h on h.id=b.homestay_id left join guides g on g.id=b.guide_id left join experiences e on e.id=b.experience_id
    join destinations d on d.id=coalesce(h.destination_id,g.destination_id,e.destination_id) group by d.district order by n desc`);
  const [counts] = await q(`select (select count(*)::int from local_businesses where status='published') businesses, (select count(*)::int from guides where status='published') guides,
    (select count(*)::int from destinations where is_hidden_gem and status='published') hidden_gems,
    (select count(*)::int from local_businesses where is_demo) + (select count(*)::int from guides where is_demo) as demo_rows`);
  res.json({ byStatus, byType, byDistrict, ...counts, note: counts.demo_rows > 0 ? 'Includes seeded demo records.' : null });
}));

admin.get('/destinations', wrap(async (_req, res) => {
  res.json({ items: await q('select id,slug,name,district,category,status,is_hidden_gem,popularity from destinations order by name') });
}));
admin.post('/destinations/:id/status', wrap(async (req, res) => {
  const { status } = parse(z.object({ status: z.enum(['published', 'draft']) }), req.body);
  const rows = await q('update destinations set status=$2 where id=$1 returning id', [parse(uuid, req.params.id), status]);
  if (!rows.length) throw new HttpError(404, 'Destination not found.');
  res.json({ ok: true });
}));
