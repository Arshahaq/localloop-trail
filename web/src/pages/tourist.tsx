import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LayoutDashboard, CalendarCheck, Heart, Star, UserRound, Bell, Map as MapIcon, Send } from 'lucide-react';
import { api, fmtDate, label, money, ApiError, STATIC_DEMO } from '../api';
import { Button, Dialog, Empty, ErrorBox, Field, ListSkeleton, PageHead, Stars, StatusPill, inputCls, useFetch, useTitle } from '../components/ui';
import { DashShell, Stat, type DashLink } from '../components/Dash';
import { SubmissionForm } from './community';
import { useAuth } from '../auth';
import { useToast } from '../toast';
import { SaveButton } from '../components/Save';

const links: DashLink[] = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true }, { to: '/dashboard/bookings', label: 'My bookings', icon: CalendarCheck },
  { to: '/dashboard/wishlist', label: 'Wishlist', icon: Heart }, { to: '/dashboard/trips', label: 'My trip plans', icon: MapIcon },
  { to: '/dashboard/reviews', label: 'My reviews', icon: Star }, { to: '/dashboard/submissions', label: 'My submissions', icon: Send },
  { to: '/dashboard/notifications', label: 'Notifications', icon: Bell }, { to: '/dashboard/profile', label: 'Profile', icon: UserRound },
];
export const TouristShell = () => <DashShell title="My account" links={links} />;

export function Overview() {
  useTitle('Dashboard'); const { user } = useAuth();
  const b = useFetch(() => api<{ items: any[] }>('/bookings')); const w = useFetch(() => api<{ items: any[] }>('/wishlist'));
  const items = b.data?.items ?? [];
  return (
    <>
      <PageHead title={`Hello, ${user!.full_name.split(' ')[0]}`} sub="Here is where your trips stand." />
      <div className="grid gap-4 sm:grid-cols-3"><Stat label="Pending requests" value={items.filter(i => i.status === 'pending').length} /><Stat label="Upcoming (accepted or confirmed)" value={items.filter(i => ['accepted', 'confirmed'].includes(i.status)).length} /><Stat label="Saved places" value={w.data?.items.length ?? 0} /></div>
      <h2 className="mb-3 mt-10 text-2xl">Latest bookings</h2>
      {b.loading ? <ListSkeleton n={2} /> : !items.length ? <Empty title="No bookings yet"><Link to="/explore" className="underline">Find a place to stay or something to do</Link></Empty> : <ul className="space-y-3">{items.slice(0, 3).map(i => <BookingRow key={i.id} b={i} />)}</ul>}
    </>
  );
}
const BookingRow = ({ b }: { b: any }) => (
  <li><Link to={`/dashboard/bookings/${b.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-line bg-white p-4 hover:border-forest">
    <span><strong>{b.title}</strong><span className="block text-sm text-muted">{label(b.type)} · {fmtDate(b.start_date)}{b.end_date !== b.start_date && ` to ${fmtDate(b.end_date)}`}</span></span><StatusPill s={b.status} /></Link></li>
);

export function MyBookings() {
  useTitle('My bookings'); const { data, loading, error, reload } = useFetch(() => api<{ items: any[] }>('/bookings'));
  return <><PageHead title="My bookings" />{error ? <ErrorBox message={error} retry={reload} /> : loading ? <ListSkeleton /> : !data!.items.length ? <Empty title="No bookings yet" /> : <ul className="space-y-3">{data!.items.map(b => <BookingRow key={b.id} b={b} />)}</ul>}</>;
}

export function BookingDetail() {
  const { id } = useParams(); const toast = useToast(); const { data: b, loading, error, reload } = useFetch(() => api<any>(`/bookings/${id}`), [id]);
  const [reviewOpen, setReviewOpen] = useState(false); const [rating, setRating] = useState(5); const [body, setBody] = useState(''); const [rerr, setRerr] = useState(''); const [busy, setBusy] = useState(false);
  useTitle('Booking details');
  const act = async (status: string) => { try { await api(`/bookings/${id}/status`, { body: { status } }); toast(status === 'cancelled' ? 'Booking cancelled.' : 'Booking confirmed.'); reload(); } catch (e: any) { toast(e.message, 'err'); } };
  const review = async (e: React.FormEvent) => {
    e.preventDefault(); setRerr(''); if (body.trim().length < 10) return setRerr('Write at least 10 characters.'); setBusy(true);
    try { const r = await api<any>('/reviews', { body: { booking_id: id, rating, body } }); toast(r.message); setReviewOpen(false); reload(); } catch (x) { setRerr(x instanceof ApiError ? x.message : 'Failed'); } finally { setBusy(false); }
  };
  if (loading) return <ListSkeleton n={1} />; if (error || !b) return <ErrorBox message={error || 'Not found'} retry={reload} />;
  return (
    <>
      <PageHead title={b.title} sub={`${label(b.type)} · ${b.destination_name}`} action={<StatusPill s={b.status} />} />
      <dl className="grid gap-3 sm:grid-cols-2">{[['Dates', `${fmtDate(b.start_date)}${b.end_date !== b.start_date ? ` to ${fmtDate(b.end_date)}` : ''}`], ['Guests', b.guests], ['Host', b.provider_name], ['Estimated total', money(b.total_estimate)]].map(([k, v]) => <div key={k as string} className="rounded-sm border border-line bg-white p-4"><dt className="text-sm text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
      {b.note && <p className="mt-4 rounded-sm border border-line bg-white p-4 text-sm"><strong>Your message:</strong> {b.note}</p>}
      <h2 className="mb-2 mt-8 text-2xl">Status history</h2>
      <ol className="space-y-1 text-sm">{b.history.map((h: any, i: number) => <li key={i}><StatusPill s={h.to_status} /> <span className="text-muted">{new Date(h.changed_at).toLocaleString('en-IN')}</span></li>)}</ol>
      <div className="mt-6 flex flex-wrap gap-3">
        {b.status === 'accepted' && <Button onClick={() => act('confirmed')}>Confirm booking</Button>}
        {['pending', 'accepted', 'confirmed'].includes(b.status) && <Button variant="danger" onClick={() => { if (confirm('Cancel this booking?')) act('cancelled'); }}>Cancel booking</Button>}
        {b.status === 'completed' && !b.has_review && <Button onClick={() => setReviewOpen(true)}>Write a review</Button>}
        {b.has_review && <span className="text-sm text-muted">You have reviewed this booking.</span>}
      </div>
      {b.status === 'accepted' && <p className="mt-3 text-sm text-muted">The host accepted. Confirm to lock in your dates.</p>}
      <Dialog open={reviewOpen} onClose={() => setReviewOpen(false)} title="Write a review">
        <form onSubmit={review} noValidate className="space-y-4">
          <fieldset><legend className="mb-1.5 text-sm font-semibold">Rating</legend><div className="flex gap-1">{[1, 2, 3, 4, 5].map(n => <label key={n} className="cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2"><input type="radio" name="rating" className="sr-only" checked={rating === n} onChange={() => setRating(n)} /><Star className={`size-8 ${n <= rating ? 'fill-sand text-sand' : 'text-line'}`} aria-label={`${n} star${n > 1 ? 's' : ''}`} /></label>)}</div></fieldset>
          <Field id="rv-b" label="Your review" error={rerr}><textarea id="rv-b" rows={4} value={body} onChange={e => setBody(e.target.value)} className={inputCls} maxLength={1500} /></Field>
          <div className="flex gap-2"><Button type="submit" loading={busy}>Submit review</Button><Button type="button" variant="ghost" onClick={() => setReviewOpen(false)}>Cancel</Button></div>
        </form>
      </Dialog>
    </>
  );
}

export function Wishlist() {
  useTitle('Wishlist'); const { data, loading, error, reload } = useFetch(() => api<{ items: any[] }>('/wishlist'));
  const href = (i: any) => i.item_type === 'destination' ? `/explore/${i.slug}` : `/${i.item_type === 'homestay' ? 'homestays' : i.item_type === 'guide' ? 'guides' : 'experiences'}/${i.item_id}`;
  return <><PageHead title="Wishlist" sub="Destinations, stays and experiences you saved." />{error ? <ErrorBox message={error} retry={reload} /> : loading ? <ListSkeleton /> : !data!.items.length ? <Empty title="Nothing saved yet"><Link to="/explore" className="underline">Explore destinations</Link> and tap the heart.</Empty> : <ul className="grid gap-3 sm:grid-cols-2">{data!.items.map(i => <li key={i.item_type + i.item_id} className="flex items-center justify-between gap-3 rounded-sm border border-line bg-white p-4"><span><Link to={href(i)} className="font-semibold underline">{i.label}</Link><span className="block text-sm capitalize text-muted">{i.item_type}</span></span><span onClickCapture={() => setTimeout(reload, 400)}><SaveButton type={i.item_type} id={i.item_id} name={i.label} /></span></li>)}</ul>}</>;
}
export function MyReviews() {
  useTitle('My reviews'); const { data, loading, error, reload } = useFetch(() => api<{ items: any[] }>('/reviews/mine'));
  return <><PageHead title="My reviews" sub="You can review a booking once it is marked completed." />{error ? <ErrorBox message={error} retry={reload} /> : loading ? <ListSkeleton /> : !data!.items.length ? <Empty title="No reviews yet"><Link to="/dashboard/bookings" className="underline">Check your bookings</Link></Empty> : <ul className="space-y-3">{data!.items.map(r => <li key={r.id} className="rounded-sm border border-line bg-white p-4"><div className="flex justify-between"><strong>{r.title}</strong><StatusPill s={r.status} /></div><Stars value={r.rating} /><p className="mt-1 text-sm">{r.body}</p>{r.status === 'pending' && <p className="mt-1 text-xs text-muted">Waiting for moderation.</p>}</li>)}</ul>}</>;
}
export function Trips() {
  useTitle('My trip plans'); const toast = useToast(); const { data, loading, error, reload } = useFetch(() => api<{ items: any[] }>('/trip-plans'));
  const del = async (id: string) => { try { await api(`/trip-plans/${id}`, { method: 'DELETE' }); toast('Plan deleted.'); reload(); } catch (e: any) { toast(e.message, 'err'); } };
  return <><PageHead title="My trip plans" action={<Link to="/planner" className="text-sm font-semibold text-forest underline">New plan</Link>} />{error ? <ErrorBox message={error} retry={reload} /> : loading ? <ListSkeleton /> : !data!.items.length ? <Empty title="No saved plans"><Link to="/planner" className="underline">Build an itinerary</Link></Empty> : <ul className="space-y-4">{data!.items.map(p => <li key={p.id} className="rounded-sm border border-line bg-white p-4"><div className="flex justify-between gap-3"><div><h2 className="text-2xl">{p.title}</h2><p className="text-sm text-muted">{p.travellers} travellers · estimated {money(p.estimated_cost)}</p></div><Button variant="danger" onClick={() => del(p.id)} aria-label={`Delete ${p.title}`}>Delete</Button></div><ul className="mt-3 divide-y divide-line text-sm">{p.items.map((i: any, k: number) => <li key={k} className="flex justify-between py-1.5"><span>Day {i.day_number}: {i.label}</span><span>{i.estimated_cost ? money(i.estimated_cost) : 'Free'}</span></li>)}</ul></li>)}</ul>}</>;
}
export function MySubmissions() {
  useTitle('My submissions'); const { data, loading, reload } = useFetch(() => api<{ items: any[] }>('/submissions/mine'));
  return <><PageHead title="My submissions" sub={STATIC_DEMO ? 'Suggestions are saved in this browser only and are not shared or published.' : 'Everything you share is reviewed before it appears publicly.'} /><SubmissionForm onDone={reload} /><h2 className="mb-3 mt-8 text-2xl">Status</h2>{loading ? <ListSkeleton n={1} /> : !data!.items.length ? <Empty title="No submissions yet" /> : <ul className="space-y-3">{data!.items.map(s => <li key={s.id} className="flex items-center justify-between gap-3 rounded-sm border border-line bg-white p-4"><span><strong>{s.title}</strong><span className="block text-sm text-muted">{label(s.kind)} · {s.district}{s.moderator_note && ` · Note: ${s.moderator_note}`}</span></span><StatusPill s={s.status} /></li>)}</ul>}</>;
}
export function Notifications() {
  useTitle('Notifications'); const { data, loading, error, reload } = useFetch(() => api<{ items: any[]; unread: number }>('/notifications'));
  return <><PageHead title="Notifications" action={data && data.unread > 0 ? <Button variant="ghost" onClick={async () => { await api('/notifications/read', { method: 'POST', body: {} }); reload(); }}>Mark all read</Button> : undefined} />{error ? <ErrorBox message={error} retry={reload} /> : loading ? <ListSkeleton /> : !data!.items.length ? <Empty title="You’re all caught up" /> : <ul className="space-y-2">{data!.items.map(n => <li key={n.id} className={`rounded-sm border p-4 ${n.read_at ? 'border-line bg-white' : 'border-forest/40 bg-white'}`}><div className="flex justify-between gap-2"><strong>{n.link ? <Link className="underline" to={n.link}>{n.title}</Link> : n.title}</strong>{!n.read_at && <span className="text-xs font-semibold text-forest">New</span>}</div>{n.body && <p className="text-sm">{n.body}</p>}<p className="text-xs text-muted">{new Date(n.created_at).toLocaleString('en-IN')}</p></li>)}</ul>}</>;
}
export function Profile() {
  useTitle('Profile'); const { user, setUser } = useAuth(); const toast = useToast();
  const [name, setName] = useState(user!.full_name); const [phone, setPhone] = useState(user!.phone ?? ''); const [err, setErr] = useState('');
  const save = async (e: React.FormEvent) => { e.preventDefault(); setErr(''); try { const r = await api<any>('/me', { method: 'PATCH', body: { full_name: name, phone } }); setUser(r.user); toast('Profile saved.'); } catch (x: any) { setErr(x.message); } };
  return <><PageHead title="Profile" /><form onSubmit={save} noValidate className="max-w-md space-y-4"><Field id="pf-e" label="Email"><input id="pf-e" value={user!.email} disabled className={`${inputCls} bg-paper`} /></Field><Field id="pf-n" label="Full name"><input id="pf-n" value={name} onChange={e => setName(e.target.value)} className={inputCls} /></Field><Field id="pf-p" label="Phone (optional)" error={err}><input id="pf-p" value={phone} onChange={e => setPhone(e.target.value)} className={inputCls} /></Field><Button type="submit">Save changes</Button></form></>;
}
