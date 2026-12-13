import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { LayoutDashboard, ListChecks, Inbox, CalendarDays, Star, BarChart3, ShieldCheck, Store } from 'lucide-react';
import { api, fmtDate, label, money, ApiError } from '../api';
import { Button, Empty, ErrorBox, Field, ListSkeleton, PageHead, Stars, StatusPill, Verified, inputCls, useFetch, useTitle } from '../components/ui';
import { DashShell, Stat, type DashLink } from '../components/Dash';
import { useToast } from '../toast';

const links: DashLink[] = [
  { to: '/business', label: 'Overview', icon: LayoutDashboard, end: true }, { to: '/business/listings', label: 'Listings', icon: ListChecks }, { to: '/business/profile', label: 'Business profile', icon: Store },
  { to: '/business/requests', label: 'Booking requests', icon: Inbox }, { to: '/business/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/business/reviews', label: 'Reviews', icon: Star }, { to: '/business/analytics', label: 'Analytics', icon: BarChart3 }, { to: '/business/verification', label: 'Verification', icon: ShieldCheck },
];
export const BusinessShell = () => <DashShell title="Business" links={links} />;

export function BizOverview() {
  useTitle('Business overview'); const a = useFetch(() => api<any>('/business/analytics')); const l = useFetch(() => api<any>('/business/listings'));
  const n = l.data ? l.data.homestays.length + l.data.guides.length + l.data.experiences.length + l.data.businesses.length : 0;
  const pending = l.data ? [...l.data.homestays, ...l.data.guides, ...l.data.experiences, ...l.data.businesses].filter((x: any) => x.status === 'pending').length : 0;
  return <><PageHead title="Overview" />{a.error ? <ErrorBox message={a.error} retry={a.reload} /> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><Stat label="Awaiting your reply" value={a.data?.pending ?? '–'} /><Stat label="Active bookings" value={a.data?.active ?? '–'} /><Stat label="Completed" value={a.data?.completed ?? '–'} /><Stat label="Listings" value={n} note={pending ? `${pending} awaiting admin approval` : undefined} /></div>}{(a.data?.pending ?? 0) > 0 && <p className="mt-6"><Link to="/business/requests" className="font-semibold text-forest underline">Respond to {a.data.pending} pending request(s)</Link></p>}</>;
}

export function Listings() {
  useTitle('Manage listings'); const toast = useToast(); const { data, loading, error, reload } = useFetch(() => api<any>('/business/listings'));
  const del = async (kind: string, id: string) => { if (!confirm('Delete this listing?')) return; try { await api(`/business/listings/${kind}/${id}`, { method: 'DELETE' }); toast('Listing deleted.'); reload(); } catch (e: any) { toast(e.message, 'err'); } };
  const sect = (title: string, kind: string, rows: any[], price: (r: any) => string) => (
    <section className="mb-8"><h2 className="mb-3 text-2xl">{title}</h2>{!rows.length ? <Empty title={`No ${title.toLowerCase()} yet`} /> : <ul className="space-y-2">{rows.map(r => <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-line bg-white p-4"><span><strong>{r.title}</strong><span className="block text-sm text-muted">{price(r)}</span></span><span className="flex items-center gap-2"><StatusPill s={r.status} /><Link className="text-sm font-semibold underline" to={`/business/listings/${kind}/${r.id}`}>Edit</Link><Button variant="danger" onClick={() => del(kind, r.id)} aria-label={`Delete ${r.title}`}>Delete</Button></span></li>)}</ul>}</section>
  );
  return <><PageHead title="Listings" sub="New listings are reviewed by an admin before they appear publicly." action={<Link to="/business/listings/new" className="rounded-sm bg-forest px-4 py-2.5 text-sm font-semibold text-white">Add new listing</Link>} />
    {error ? <ErrorBox message={error} retry={reload} /> : loading ? <ListSkeleton /> : <>{sect('Homestays', 'homestay', data.homestays, r => `${money(r.price_per_night)} / night`)}{sect('Guide profiles', 'guide', data.guides, r => `${money(r.price_per_day)} / day`)}{sect('Experiences', 'experience', data.experiences, r => `${money(r.price_per_person)} / person`)}</>}</>;
}

const AMEN = ['Breakfast included', 'Wi-Fi', 'Parking', 'Hot water', 'Home-cooked meals', 'Garden', 'Kitchenette'];
export function ListingForm() {
  const { kind: k, id } = useParams(); const editing = !!id; const nav = useNavigate(); const toast = useToast();
  const [kind, setKind] = useState<'homestay' | 'guide' | 'experience'>((k as any) ?? 'homestay');
  const dests = useFetch(() => api<{ items: any[] }>('/destinations'));
  const [v, setV] = useState<any>({ destination_id: '', title: '', description: '', price: '', max_guests: 2, bedrooms: 1, amenities: [] as string[], languages: 'English, Kannada', specializations: '', years_experience: 0, provider_name: '', category: 'cooking', duration_hours: 2, capacity: 8 });
  const [errs, setErrs] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false);
  const existing = useFetch(async () => { if (!editing) return null; const r = await api<any>(`/business/listings/${kind}/${id}`); setV((p: any) => ({ ...p, ...r, title: r.title ?? r.display_name, description: r.description ?? r.bio, price: r.price_per_night ?? r.price_per_day ?? r.price_per_person, languages: r.languages?.join(', ') ?? p.languages, specializations: r.specializations?.join(', ') ?? '', duration_hours: Number(r.duration_hours ?? 2) })); return r; }, [id]);
  const set = (key: string) => (e: React.ChangeEvent<any>) => setV({ ...v, [key]: e.target.value });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); const er: Record<string, string> = {};
    if (!v.destination_id) er.destination_id = 'Choose a destination'; if (String(v.title).trim().length < 3) er.title = 'Enter a title (3+ characters)'; if (String(v.description).trim().length < 20) er.description = 'Describe it in at least 20 characters';
    if (!(Number(v.price) >= (kind === 'experience' ? 0 : 100))) er.price = 'Enter a valid price in ₹'; if (kind === 'experience' && String(v.provider_name).trim().length < 2) er.provider_name = 'Enter the host or provider name';
    setErrs(er); if (Object.keys(er).length) return; setBusy(true);
    const list = (s: string) => s.split(',').map(x => x.trim()).filter(Boolean);
    const body: any = kind === 'homestay' ? { destination_id: v.destination_id, title: v.title, description: v.description, price_per_night: Number(v.price), max_guests: Number(v.max_guests), bedrooms: Number(v.bedrooms), amenities: v.amenities }
      : kind === 'guide' ? { destination_id: v.destination_id, display_name: v.title, bio: v.description, languages: list(String(v.languages)), specializations: list(String(v.specializations)), years_experience: Number(v.years_experience), price_per_day: Number(v.price) }
      : { destination_id: v.destination_id, title: v.title, provider_name: v.provider_name, description: v.description, category: v.category, price_per_person: Number(v.price), duration_hours: Number(v.duration_hours), capacity: Number(v.capacity) };
    try { await api(editing ? `/business/listings/${kind}/${id}` : `/business/listings/${kind}`, { method: editing ? 'PUT' : 'POST', body }); toast(editing ? 'Listing updated.' : 'Listing submitted for admin approval.'); nav('/business/listings'); }
    catch (x) { setErrs({ form: x instanceof ApiError ? x.message : 'Could not save' }); } finally { setBusy(false); }
  };
  useTitle(editing ? 'Edit listing' : 'Add listing');
  // Wait for the saved data so late-arriving values can never overwrite what the user types.
  if (editing && existing.loading) return <><PageHead title="Edit listing" /><ListSkeleton n={2} /></>;
  if (editing && existing.error) return <ErrorBox message={existing.error} retry={existing.reload} />;
  return (
    <><PageHead title={editing ? 'Edit listing' : 'Add new listing'} />
      <form onSubmit={submit} noValidate className="grid max-w-2xl gap-4" aria-busy={existing.loading}>
        {!editing && <Field id="lf-k" label="Listing type"><select id="lf-k" value={kind} onChange={e => setKind(e.target.value as any)} className={inputCls}><option value="homestay">Homestay</option><option value="guide">Guide profile</option><option value="experience">Experience</option></select></Field>}
        <Field id="lf-d" label="Destination" error={errs.destination_id}><select id="lf-d" value={v.destination_id} onChange={set('destination_id')} className={inputCls}><option value="">Choose…</option>{(dests.data?.items ?? []).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
        <Field id="lf-t" label={kind === 'guide' ? 'Display name' : 'Title'} error={errs.title}><input id="lf-t" value={v.title} onChange={set('title')} className={inputCls} /></Field>
        {kind === 'experience' && <Field id="lf-pn" label="Host or provider name" error={errs.provider_name}><input id="lf-pn" value={v.provider_name} onChange={set('provider_name')} className={inputCls} /></Field>}
        <Field id="lf-ds" label={kind === 'guide' ? 'Bio' : 'Description'} error={errs.description}><textarea id="lf-ds" rows={4} value={v.description} onChange={set('description')} className={inputCls} /></Field>
        <Field id="lf-pr" label={`Price in ₹ ${kind === 'homestay' ? 'per night' : kind === 'guide' ? 'per day' : 'per person'}`} error={errs.price}><input id="lf-pr" type="number" min={0} value={v.price} onChange={set('price')} className={inputCls} /></Field>
        {kind === 'homestay' && <><div className="grid grid-cols-2 gap-3"><Field id="lf-mg" label="Max guests"><input id="lf-mg" type="number" min={1} max={30} value={v.max_guests} onChange={set('max_guests')} className={inputCls} /></Field><Field id="lf-bd" label="Bedrooms"><input id="lf-bd" type="number" min={0} value={v.bedrooms} onChange={set('bedrooms')} className={inputCls} /></Field></div>
          <fieldset><legend className="mb-1.5 text-sm font-semibold">Amenities</legend><div className="flex flex-wrap gap-2">{AMEN.map(a => <label key={a} className="flex items-center gap-1.5 rounded-sm border border-line bg-white px-3 py-1.5 text-sm"><input type="checkbox" checked={v.amenities.includes(a)} onChange={() => setV({ ...v, amenities: v.amenities.includes(a) ? v.amenities.filter((x: string) => x !== a) : [...v.amenities, a] })} />{a}</label>)}</div></fieldset></>}
        {kind === 'guide' && <><Field id="lf-l" label="Languages (comma separated)"><input id="lf-l" value={v.languages} onChange={set('languages')} className={inputCls} /></Field><Field id="lf-s" label="Specialisms (comma separated)"><input id="lf-s" value={v.specializations} onChange={set('specializations')} className={inputCls} /></Field><Field id="lf-y" label="Years of experience"><input id="lf-y" type="number" min={0} value={v.years_experience} onChange={set('years_experience')} className={inputCls} /></Field></>}
        {kind === 'experience' && <div className="grid grid-cols-3 gap-3"><Field id="lf-c" label="Type"><select id="lf-c" value={v.category} onChange={set('category')} className={inputCls}>{['plantation', 'cooking', 'pottery', 'village_walk', 'food', 'craft', 'performing_arts', 'nature_walk'].map(c => <option key={c} value={c}>{label(c)}</option>)}</select></Field><Field id="lf-h" label="Hours"><input id="lf-h" type="number" step="0.5" min={0.5} value={v.duration_hours} onChange={set('duration_hours')} className={inputCls} /></Field><Field id="lf-cp" label="Capacity"><input id="lf-cp" type="number" min={1} value={v.capacity} onChange={set('capacity')} className={inputCls} /></Field></div>}
        {errs.form && <p role="alert" className="text-sm text-danger">{errs.form}</p>}
        <div className="flex gap-3"><Button type="submit" loading={busy}>{editing ? 'Save changes' : 'Submit listing'}</Button><Button type="button" variant="ghost" onClick={() => nav('/business/listings')}>Cancel</Button></div>
      </form></>
  );
}

export function Requests() {
  useTitle('Booking requests'); const toast = useToast(); const { data, loading, error, reload } = useFetch(() => api<{ items: any[] }>('/bookings?as=provider'));
  const act = async (id: string, status: string) => { try { await api(`/bookings/${id}/status`, { body: { status } }); toast({ accepted: 'Request accepted.', rejected: 'Request declined.', completed: 'Marked complete.', cancelled: 'Booking cancelled.' }[status] ?? 'Updated.'); reload(); } catch (e: any) { toast(e.message, 'err'); } };
  return <><PageHead title="Booking requests" />{error ? <ErrorBox message={error} retry={reload} /> : loading ? <ListSkeleton /> : !data!.items.length ? <Empty title="No requests yet" /> : <ul className="space-y-3">{data!.items.map(b => <li key={b.id} className="rounded-sm border border-line bg-white p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><strong>{b.title}</strong><p className="text-sm text-muted">{b.tourist_name} · {b.guests} guest{b.guests > 1 ? 's' : ''} · {fmtDate(b.start_date)}{b.end_date !== b.start_date && ` to ${fmtDate(b.end_date)}`} · {money(b.total_estimate)}</p>{b.note && <p className="mt-1 text-sm">“{b.note}”</p>}</div><StatusPill s={b.status} /></div>
    <div className="mt-3 flex flex-wrap gap-2">{b.status === 'pending' && <><Button onClick={() => act(b.id, 'accepted')}>Accept</Button><Button variant="danger" onClick={() => act(b.id, 'rejected')}>Decline</Button></>}{b.status === 'confirmed' && new Date(b.end_date) <= new Date() && <Button onClick={() => act(b.id, 'completed')}>Mark completed</Button>}{['accepted', 'confirmed'].includes(b.status) && <Button variant="ghost" onClick={() => { if (confirm('Cancel this booking?')) act(b.id, 'cancelled'); }}>Cancel</Button>}</div></li>)}</ul>}</>;
}

export function Calendar() {
  useTitle('Booking calendar'); const { data, loading, error, reload } = useFetch(() => api<{ items: any[] }>('/business/calendar'));
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate(); const lead = month.getDay();
  const iso = (d: number) => `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const on = (d: number) => (data?.items ?? []).filter(b => iso(d) >= b.start_date && iso(d) <= (b.type === 'homestay' ? b.end_date : b.end_date));
  return <><PageHead title="Booking calendar" action={<div className="flex items-center gap-2"><Button variant="ghost" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Previous month">Prev</Button><strong aria-live="polite" className="min-w-36 text-center">{month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</strong><Button variant="ghost" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Next month">Next</Button></div>} />
    {error ? <ErrorBox message={error} retry={reload} /> : loading ? <ListSkeleton n={1} /> : <div className="overflow-x-auto"><div className="grid min-w-[640px] grid-cols-7 gap-px rounded-sm border border-line bg-line text-sm" role="grid" aria-label="Calendar">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => <div key={d} role="columnheader" className="bg-paper p-2 font-semibold">{d}</div>)}{Array.from({ length: lead }, (_, i) => <div key={'e' + i} className="bg-paper" />)}{Array.from({ length: days }, (_, i) => <div key={i} role="gridcell" className="min-h-24 bg-white p-1.5"><span className="text-xs text-muted">{i + 1}</span>{on(i + 1).map(b => <p key={b.id} title={`${b.title} (${b.status})`} className={`mt-1 truncate rounded-sm px-1 text-xs font-semibold ${b.status === 'pending' ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'}`}>{b.title}</p>)}</div>)}</div></div>}
    <p className="mt-3 text-sm text-muted">Amber = awaiting your reply. Green = accepted, confirmed or completed.</p></>;
}

export function BizReviews() {
  useTitle('Customer reviews'); const { data, loading, error, reload } = useFetch(() => api<{ items: any[] }>('/business/reviews'));
  return <><PageHead title="Customer reviews" sub="Approved reviews from guests with completed bookings." />{error ? <ErrorBox message={error} retry={reload} /> : loading ? <ListSkeleton /> : !data!.items.length ? <Empty title="No approved reviews yet" /> : <ul className="space-y-3">{data!.items.map(r => <li key={r.id} className="rounded-sm border border-line bg-white p-4"><strong>{r.title}</strong> <Stars value={r.rating} /><p className="mt-1 text-sm">{r.body}</p><p className="text-xs text-muted">{r.full_name}</p></li>)}</ul>}</>;
}

export function Analytics() {
  useTitle('Business analytics'); const { data: a, loading, error, reload } = useFetch(() => api<any>('/business/analytics'));
  if (loading) return <ListSkeleton n={2} />; if (error) return <ErrorBox message={error} retry={reload} />;
  const max = Math.max(1, ...a.by_month.map((m: any) => m.requests));
  return <><PageHead title="Analytics" sub="Computed from your own booking requests." /><div className="grid gap-4 sm:grid-cols-3"><Stat label="Total requests" value={a.total} /><Stat label="Completed" value={a.completed} /><Stat label="Declined or cancelled" value={a.declined} /></div><div className="mt-4"><Stat label="Estimated value of completed bookings" value={money(a.completed_value)} note="Based on estimates at request time. LocalLoop does not process payments." /></div>
    <h2 className="mb-3 mt-8 text-2xl">Requests by month</h2>{!a.by_month.length ? <Empty title="No requests yet">Charts appear once you receive bookings.</Empty> : <ul className="space-y-2">{a.by_month.map((m: any) => <li key={m.month} className="flex items-center gap-3 text-sm"><span className="w-24">{m.month}</span><span className="h-6 rounded-sm bg-forest" style={{ width: `${(m.requests / max) * 100}%`, minWidth: 8 }} /><strong>{m.requests}</strong></li>)}</ul>}</>;
}

export function BizProfile() {
  useTitle('Business profile'); const toast = useToast(); const dests = useFetch(() => api<{ items: any[] }>('/destinations')); const l = useFetch(() => api<any>('/business/listings'));
  const [v, setV] = useState({ destination_id: '', name: '', category: 'food', description: '', contact_phone: '', contact_email: '', address: '' }); const [errs, setErrs] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<any>) => setV({ ...v, [k]: e.target.value });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); const er: Record<string, string> = {};
    if (!v.destination_id) er.destination_id = 'Choose a destination'; if (v.name.trim().length < 3) er.name = 'Enter the business name'; if (v.description.trim().length < 20) er.description = 'Describe it in at least 20 characters';
    if (v.contact_email && !/^\S+@\S+\.\S+$/.test(v.contact_email)) er.contact_email = 'Enter a valid email'; if (v.contact_phone && !/^[0-9+\-\s]{7,20}$/.test(v.contact_phone)) er.contact_phone = 'Enter a valid phone number';
    setErrs(er); if (Object.keys(er).length) return; setBusy(true);
    try { await api('/business/businesses', { body: v }); toast('Business profile saved in this browser.'); l.reload(); setV({ ...v, name: '', description: '' }); } catch (x) { toast(x instanceof ApiError ? x.message : 'Failed', 'err'); } finally { setBusy(false); }
  };
  return <><PageHead title="Business profile" sub="Create a local business profile. It is saved in this browser and does not appear in public listings." />
    {(l.data?.businesses.length ?? 0) > 0 && <ul className="mb-8 space-y-2">{l.data.businesses.map((b: any) => <li key={b.id} className="flex items-center justify-between rounded-sm border border-line bg-white p-4"><span><strong>{b.name}</strong><span className="block text-sm text-muted">{label(b.category)}</span></span><span className="flex items-center gap-3"><Verified v={b.verification} /><StatusPill s={b.status} /></span></li>)}</ul>}
    <form onSubmit={submit} noValidate className="grid max-w-2xl gap-4"><Field id="bp-n" label="Business name" error={errs.name}><input id="bp-n" value={v.name} onChange={set('name')} className={inputCls} /></Field>
      <div className="grid gap-3 sm:grid-cols-2"><Field id="bp-c" label="Category"><select id="bp-c" value={v.category} onChange={set('category')} className={inputCls}>{['food', 'handicrafts', 'art_culture', 'local_shopping', 'traditional_activities', 'tourism_services'].map(c => <option key={c} value={c}>{label(c)}</option>)}</select></Field><Field id="bp-d" label="Destination" error={errs.destination_id}><select id="bp-d" value={v.destination_id} onChange={set('destination_id')} className={inputCls}><option value="">Choose…</option>{(dests.data?.items ?? []).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field></div>
      <Field id="bp-ds" label="Description" error={errs.description}><textarea id="bp-ds" rows={4} value={v.description} onChange={set('description')} className={inputCls} /></Field>
      <div className="grid gap-3 sm:grid-cols-2"><Field id="bp-p" label="Phone" error={errs.contact_phone}><input id="bp-p" value={v.contact_phone} onChange={set('contact_phone')} className={inputCls} /></Field><Field id="bp-e" label="Email" error={errs.contact_email}><input id="bp-e" value={v.contact_email} onChange={set('contact_email')} className={inputCls} /></Field></div>
      <Field id="bp-a" label="Address"><input id="bp-a" value={v.address} onChange={set('address')} className={inputCls} /></Field><div><Button type="submit" loading={busy}>Save business profile</Button></div></form></>;
}

export function Verification() {
  useTitle('Verification'); const toast = useToast(); const l = useFetch(() => api<any>('/business/listings')); const [target, setTarget] = useState(''); const [note, setNote] = useState(''); const [err, setErr] = useState('');
  const subjects = [...(l.data?.businesses ?? []).map((b: any) => ({ k: 'business_id', id: b.id, name: b.name, v: b.verification })), ...(l.data?.guides ?? []).map((g: any) => ({ k: 'guide_id', id: g.id, name: g.title, v: g.verification }))];
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setErr(''); const s = subjects.find(x => x.id === target); if (!s) return setErr('Choose a profile'); if (note.trim().length < 5) return setErr('Describe your documents (5+ characters)'); try { await api('/business/verification', { body: { [s.k]: s.id, document_note: note } }); toast('Verification request sent.'); setNote(''); l.reload(); } catch (x: any) { setErr(x.message); } };
  return <><PageHead title="Profile and verification" sub="Admins check your details before a verified badge is shown. Verification is never automatic." />{!subjects.length ? <Empty title="Add a business or guide profile first" /> : <><ul className="mb-6 space-y-2">{subjects.map(s => <li key={s.id} className="flex justify-between rounded-sm border border-line bg-white p-4"><strong>{s.name}</strong><Verified v={s.v} /></li>)}</ul>
    <form onSubmit={submit} noValidate className="max-w-xl space-y-4"><Field id="v-t" label="Profile to verify"><select id="v-t" value={target} onChange={e => setTarget(e.target.value)} className={inputCls}><option value="">Choose…</option>{subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field><Field id="v-n" label="Supporting details" error={err} hint="e.g. licence or registration number, website or reference"><textarea id="v-n" rows={3} value={note} onChange={e => setNote(e.target.value)} className={inputCls} /></Field><Button type="submit">Request verification</Button></form></>}</>;
}
