import { useState } from 'react';
import { LayoutDashboard, Users, ShieldCheck, MapPinned, Home, UserCheck, Sparkles, Inbox, MessageSquare, Store, BarChart3 } from 'lucide-react';
import { api, fmtDate, label, money } from '../api';
import { Button, DemoTag, Empty, ErrorBox, ListSkeleton, PageHead, StatusPill, useFetch, useTitle } from '../components/ui';
import { DashShell, Stat, Table, type DashLink } from '../components/Dash';
import { useAuth } from '../auth';
import { useToast } from '../toast';

const links: DashLink[] = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true }, { to: '/admin/users', label: 'Users', icon: Users }, { to: '/admin/verification', label: 'Verification', icon: ShieldCheck },
  { to: '/admin/destinations', label: 'Destinations', icon: MapPinned }, { to: '/admin/homestays', label: 'Homestays', icon: Home }, { to: '/admin/guides', label: 'Guides', icon: UserCheck },
  { to: '/admin/experiences', label: 'Experiences', icon: Sparkles }, { to: '/admin/businesses', label: 'Businesses', icon: Store }, { to: '/admin/submissions', label: 'Hidden gems', icon: Inbox },
  { to: '/admin/bookings', label: 'Bookings', icon: Inbox }, { to: '/admin/reviews', label: 'Reviews', icon: MessageSquare }, { to: '/admin/reports', label: 'Impact and reports', icon: BarChart3 },
];
export const AdminShell = () => <DashShell title="Admin" links={links} />;

export function AdminOverview() {
  useTitle('Admin overview'); const { data, error, reload } = useFetch(() => api<any>('/admin/overview'));
  return <><PageHead title="Overview" />{error ? <ErrorBox message={error} retry={reload} /> : !data ? <ListSkeleton n={2} /> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><Stat label="Users" value={data.users} /><Stat label="Listings awaiting approval" value={data.pending_listings} /><Stat label="Submissions to review" value={data.pending_submissions} /><Stat label="Reviews to moderate" value={data.pending_reviews} /><Stat label="Verification requests" value={data.pending_verifications} /><Stat label="Business owners" value={data.owners} /><Stat label="Bookings" value={data.bookings} /></div>}</>;
}

export function AdminUsers() {
  useTitle('User management'); const { user } = useAuth(); const toast = useToast(); const { data, loading, error, reload } = useFetch(() => api<{ items: any[] }>('/admin/users'));
  const patch = async (id: string, body: any) => { try { await api(`/admin/users/${id}`, { method: 'PATCH', body }); toast('User updated.'); reload(); } catch (e: any) { toast(e.message, 'err'); } };
  return <><PageHead title="User management" />{error ? <ErrorBox message={error} retry={reload} /> : loading ? <ListSkeleton /> : <Table head={['Name', 'Email', 'Role', 'Status', 'Actions']}>{data!.items.map(u => <tr key={u.id}><td className="px-4 py-3 font-semibold">{u.full_name}</td><td className="px-4 py-3">{u.email}</td><td className="px-4 py-3"><label className="sr-only" htmlFor={`r-${u.id}`}>Role for {u.full_name}</label><select id={`r-${u.id}`} disabled={u.id === user!.id} value={u.role} onChange={e => patch(u.id, { role: e.target.value })} className="rounded-sm border border-line bg-white px-2 py-1">{['tourist', 'business_owner', 'admin'].map(r => <option key={r} value={r}>{label(r)}</option>)}</select></td><td className="px-4 py-3">{u.is_active ? 'Active' : 'Deactivated'}</td><td className="px-4 py-3">{u.id !== user!.id && <Button variant="ghost" onClick={() => patch(u.id, { is_active: !u.is_active })}>{u.is_active ? 'Deactivate' : 'Reactivate'}</Button>}</td></tr>)}</Table>}</>;
}

function ListingAdmin({ type, title }: { type: 'homestays' | 'guides' | 'experiences' | 'businesses'; title: string }) {
  useTitle(title); const toast = useToast(); const { data, loading, error, reload } = useFetch(() => api<{ items: any[] }>(`/admin/listings/${type}`));
  const set = async (id: string, status: string) => { try { await api(`/admin/listings/${type}/${id}/status`, { body: { status } }); toast(status === 'published' ? 'Listing approved.' : `Listing ${status}.`); reload(); } catch (e: any) { toast(e.message, 'err'); } };
  return <><PageHead title={title} sub="Pending listings are hidden from the public until approved." />{error ? <ErrorBox message={error} retry={reload} /> : loading ? <ListSkeleton /> : !data!.items.length ? <Empty title="Nothing here yet" /> : <Table head={['Title', 'Owner', 'Status', 'Actions']}>{data!.items.map(r => <tr key={r.id}><td className="px-4 py-3 font-semibold">{r.title} {r.is_demo && <DemoTag />}</td><td className="px-4 py-3">{r.owner_name}</td><td className="px-4 py-3"><StatusPill s={r.status} /></td><td className="flex gap-2 px-4 py-3">{r.status !== 'published' && <Button onClick={() => set(r.id, 'published')}>Approve</Button>}{r.status === 'pending' && <Button variant="danger" onClick={() => set(r.id, 'rejected')}>Reject</Button>}{r.status === 'published' && <Button variant="ghost" onClick={() => set(r.id, 'pending')}>Unpublish</Button>}</td></tr>)}</Table>}</>;
}
export const AdminHomestays = () => <ListingAdmin type="homestays" title="Homestay management" />;
export const AdminGuides = () => <ListingAdmin type="guides" title="Guide management" />;
export const AdminExperiences = () => <ListingAdmin type="experiences" title="Experience management" />;
export const AdminBusinesses = () => <ListingAdmin type="businesses" title="Business management" />;

export function AdminDestinations() {
  useTitle('Destination management'); const toast = useToast(); const { data, loading, error, reload } = useFetch(() => api<{ items: any[] }>('/admin/destinations'));
  const set = async (id: string, status: string) => { try { await api(`/admin/destinations/${id}/status`, { body: { status } }); toast(`Destination ${status === 'published' ? 'published' : 'hidden'}.`); reload(); } catch (e: any) { toast(e.message, 'err'); } };
  return <><PageHead title="Destination management" sub="Publish or hide destinations. Hidden ones disappear from the public site." />{error ? <ErrorBox message={error} retry={reload} /> : loading ? <ListSkeleton /> : <Table head={['Name', 'District', 'Category', 'Status', 'Action']}>{data!.items.map(d => <tr key={d.id}><td className="px-4 py-3 font-semibold">{d.name}{d.is_hidden_gem && ' (hidden gem)'}</td><td className="px-4 py-3">{d.district}</td><td className="px-4 py-3 capitalize">{d.category}</td><td className="px-4 py-3"><StatusPill s={d.status} /></td><td className="px-4 py-3"><Button variant="ghost" onClick={() => set(d.id, d.status === 'published' ? 'draft' : 'published')}>{d.status === 'published' ? 'Hide' : 'Publish'}</Button></td></tr>)}</Table>}</>;
}

export function AdminVerification() {
  useTitle('Business verification'); const toast = useToast(); const { data, loading, error, reload } = useFetch(() => api<{ items: any[] }>('/admin/verifications'));
  const decide = async (id: string, status: string) => { try { await api(`/admin/verifications/${id}`, { body: { status } }); toast(`Marked ${status}.`); reload(); } catch (e: any) { toast(e.message, 'err'); } };
  return <><PageHead title="Business verification" sub="Check the supporting details before granting a verified badge." />{error ? <ErrorBox message={error} retry={reload} /> : loading ? <ListSkeleton /> : !data!.items.length ? <Empty title="No verification requests" /> : <ul className="space-y-3">{data!.items.map(v => <li key={v.id} className="rounded-sm border border-line bg-white p-4"><div className="flex justify-between"><strong>{v.subject}</strong><StatusPill s={v.status} /></div><p className="text-sm text-muted">{v.owner_name}</p><p className="mt-1 text-sm">{v.document_note}</p>{v.status === 'pending' && <div className="mt-3 flex gap-2"><Button onClick={() => decide(v.id, 'verified')}>Verify</Button><Button variant="danger" onClick={() => decide(v.id, 'rejected')}>Reject</Button></div>}</li>)}</ul>}</>;
}

export function AdminSubmissions() {
  useTitle('Hidden gem submissions'); const toast = useToast(); const { data, loading, error, reload } = useFetch(() => api<{ items: any[] }>('/admin/submissions'));
  const decide = async (id: string, status: string) => { try { await api(`/admin/submissions/${id}`, { body: { status } }); toast(status === 'approved' ? 'Submission approved.' : 'Submission rejected.'); reload(); } catch (e: any) { toast(e.message, 'err'); } };
  return <><PageHead title="Hidden gem submissions" sub="Approve only places that can cope with visitors. Reject anything sensitive." />{error ? <ErrorBox message={error} retry={reload} /> : loading ? <ListSkeleton /> : !data!.items.length ? <Empty title="No submissions" /> : <ul className="space-y-3">{data!.items.map(s => <li key={s.id} className="rounded-sm border border-line bg-white p-4"><div className="flex justify-between gap-2"><div><strong>{s.title}</strong><p className="text-sm text-muted">{label(s.kind)} · {s.district} · by {s.submitter_name}</p></div><StatusPill s={s.status} /></div><p className="mt-2 text-sm">{s.description}</p>{s.responsible_note && <p className="mt-1 text-sm text-muted">Responsible note: {s.responsible_note}</p>}{s.status === 'pending' && <div className="mt-3 flex gap-2"><Button onClick={() => decide(s.id, 'approved')}>Approve</Button><Button variant="danger" onClick={() => decide(s.id, 'rejected')}>Reject</Button></div>}</li>)}</ul>}</>;
}

export function AdminBookings() {
  useTitle('Booking management'); const { data, loading, error, reload } = useFetch(() => api<{ items: any[] }>('/admin/bookings'));
  return <><PageHead title="Booking management" sub="Read-only overview of the 200 most recent bookings." />{error ? <ErrorBox message={error} retry={reload} /> : loading ? <ListSkeleton /> : !data!.items.length ? <Empty title="No bookings yet" /> : <Table head={['Type', 'Traveller', 'Host', 'Dates', 'Total', 'Status']}>{data!.items.map(b => <tr key={b.id}><td className="px-4 py-3 capitalize">{b.type}</td><td className="px-4 py-3">{b.tourist_name}</td><td className="px-4 py-3">{b.provider_name}</td><td className="px-4 py-3">{fmtDate(b.start_date)}</td><td className="px-4 py-3">{money(b.total_estimate)}</td><td className="px-4 py-3"><StatusPill s={b.status} /></td></tr>)}</Table>}</>;
}

export function AdminReviews() {
  useTitle('Review moderation'); const toast = useToast(); const { data, loading, error, reload } = useFetch(() => api<{ items: any[] }>('/admin/reviews'));
  const [busy, setBusy] = useState('');
  const decide = async (id: string, status: string) => { setBusy(id); try { await api(`/admin/reviews/${id}`, { body: { status } }); toast(`Review ${status}.`); reload(); } catch (e: any) { toast(e.message, 'err'); } finally { setBusy(''); } };
  return <><PageHead title="Review moderation" />{error ? <ErrorBox message={error} retry={reload} /> : loading ? <ListSkeleton /> : !data!.items.length ? <Empty title="No reviews" /> : <ul className="space-y-3">{data!.items.map(r => <li key={r.id} className="rounded-sm border border-line bg-white p-4"><div className="flex justify-between"><strong>{r.title} · {r.rating}/5</strong><StatusPill s={r.status} /></div><p className="mt-1 text-sm">{r.body}</p><p className="text-xs text-muted">{r.full_name}</p>{r.status === 'pending' && <div className="mt-3 flex gap-2"><Button loading={busy === r.id} onClick={() => decide(r.id, 'approved')}>Approve</Button><Button variant="danger" onClick={() => decide(r.id, 'rejected')}>Reject</Button></div>}</li>)}</ul>}</>;
}

export function AdminReports() {
  useTitle('Impact and reports'); const { data, error, reload } = useFetch(() => api<any>('/admin/reports'));
  if (error) return <ErrorBox message={error} retry={reload} />; if (!data) return <ListSkeleton n={2} />;
  const bar = (rows: { k: string; n: number }[]) => { const m = Math.max(1, ...rows.map(r => r.n)); return rows.length ? <ul className="space-y-2">{rows.map(r => <li key={r.k} className="flex items-center gap-3 text-sm"><span className="w-32 capitalize">{r.k}</span><span className="h-5 rounded-sm bg-forest" style={{ width: `${(r.n / m) * 100}%`, minWidth: 8 }} /><strong>{r.n}</strong></li>)}</ul> : <Empty title="No data yet" />; };
  return <><PageHead title="Impact and reports" sub="All figures are counts from the database." />{data.note && <p className="mb-4 flex items-center gap-2 text-sm text-muted"><DemoTag />{data.note}</p>}<div className="grid gap-4 sm:grid-cols-3"><Stat label="Published businesses" value={data.businesses} /><Stat label="Published guides" value={data.guides} /><Stat label="Hidden gems" value={data.hidden_gems} /></div>
    <div className="mt-8 grid gap-8 lg:grid-cols-3"><section><h2 className="mb-3 text-2xl">Bookings by status</h2>{bar(data.byStatus.map((r: any) => ({ k: r.status, n: r.n })))}</section><section><h2 className="mb-3 text-2xl">By type</h2>{bar(data.byType.map((r: any) => ({ k: r.type, n: r.n })))}</section><section><h2 className="mb-3 text-2xl">By district</h2>{bar(data.byDistrict.map((r: any) => ({ k: r.district, n: r.n })))}</section></div></>;
}
