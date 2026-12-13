import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api, label, money, ApiError, STATIC_DEMO } from '../api';
import { Button, Container, ErrorBox, Field, PageHead, Skeleton, inputCls, useFetch, useTitle } from '../components/ui';
import { useAuth, homeFor } from '../auth';
import { useToast } from '../toast';
import { DestinationCard } from '../components/Cards';
import MapView, { type Pin } from '../components/MapView';
import { Img } from '../components/Img';
import { Logo } from '../components/Layout';

export function SubmissionForm({ onDone }: { onDone?: () => void }) {
  const toast = useToast();
  const [v, setV] = useState({ kind: 'hidden_gem', title: '', district: '', description: '', best_season: '', responsible_note: '' });
  const [file, setFile] = useState<File | null>(null);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<any>) => setV({ ...v, [k]: e.target.value });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (v.title.trim().length < 3) er.title = 'Give it a name (3+ characters)';
    if (v.district.trim().length < 2) er.district = 'Enter the district';
    if (v.description.trim().length < 20) er.description = 'Describe it in at least 20 characters';
    if (file && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) er.file = 'Use a JPG, PNG or WebP image';
    if (file && file.size > 2 * 1024 * 1024) er.file = 'Image must be 2 MB or smaller';
    setErrs(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      let image_url: string | undefined;
      if (file) {
        const fd = new FormData();
        fd.append('file', file);
        image_url = (await api<{ url: string }>('/uploads', { form: fd })).url;
      }
      const r = await api<{ message: string }>('/submissions', {
        body: { ...v, best_season: v.best_season || undefined, responsible_note: v.responsible_note || undefined, image_url },
      });
      toast(r.message);
      setV({ kind: 'hidden_gem', title: '', district: '', description: '', best_season: '', responsible_note: '' });
      setFile(null);
      onDone?.();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : STATIC_DEMO ? 'Could not save suggestion' : 'Could not submit', 'err');
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} noValidate className="grid gap-4 rounded-sm border border-line bg-white p-6 shadow-xs sm:grid-cols-2" aria-label="Submit a place">
      <Field id="s-kind" label="What are you sharing?"><select id="s-kind" value={v.kind} onChange={set('kind')} className={inputCls}><option value="hidden_gem">Hidden destination</option><option value="experience">Local experience</option><option value="cultural_event">Cultural event</option><option value="recommendation">Community recommendation</option></select></Field>
      <Field id="s-title" label="Name" error={errs.title}><input id="s-title" value={v.title} onChange={set('title')} className={inputCls} maxLength={120} /></Field>
      <Field id="s-dist" label="District" error={errs.district}><input id="s-dist" value={v.district} onChange={set('district')} className={inputCls} /></Field>
      <Field id="s-season" label="Best season"><input id="s-season" value={v.best_season} onChange={set('best_season')} className={inputCls} placeholder="e.g. October to February" /></Field>
      <div className="sm:col-span-2"><Field id="s-desc" label="Description" error={errs.description}><textarea id="s-desc" rows={4} value={v.description} onChange={set('description')} className={inputCls} maxLength={2000} /></Field></div>
      <div className="sm:col-span-2"><Field id="s-resp" label="Responsible tourism note" hint="How should visitors behave here? Don’t include exact coordinates of sensitive sites."><input id="s-resp" value={v.responsible_note} onChange={set('responsible_note')} className={inputCls} /></Field></div>
      {!STATIC_DEMO && <div className="sm:col-span-2"><Field id="s-file" label="Photo (optional, JPG/PNG/WebP, max 2 MB)" error={errs.file}><input id="s-file" type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setFile(e.target.files?.[0] ?? null)} className="text-sm" /></Field></div>}
      <div className="sm:col-span-2 flex flex-wrap items-center gap-3"><Button type="submit" loading={busy}>{STATIC_DEMO ? 'Save suggestion' : 'Submit for review'}</Button><span className="text-xs text-muted">{STATIC_DEMO ? 'Saved in this browser only. Not shared or published.' : 'Nothing is public until an admin approves it.'}</span></div>
    </form>
  );
}

export function HiddenGems() {
  useTitle('Hidden gems');
  const { user } = useAuth();
  const gems = useFetch(() => api<{ items: any[] }>('/destinations?hidden=true'));
  const approved = useFetch(() => api<{ items: any[] }>('/submissions/approved'));
  const pins: Pin[] = (gems.data?.items ?? []).map(d => ({ id: d.id, title: d.name, lat: Number(d.lat), lng: Number(d.lng), kind: 'destination', href: `/explore/${d.slug}` }));
  return (
    <Container className="py-12">
      <p className="eyebrow mb-2 text-sand-deep">Community-Discovered</p>
      <PageHead title="Some of the best places aren’t on every map." sub="Lesser-known places with the season, local tips and responsible-travel notes that matter." />
      {gems.error ? <ErrorBox message={gems.error} retry={gems.reload} /> : gems.loading ? <Skeleton className="h-72" /> : (
        <div className="grid gap-10 lg:grid-cols-[1.35fr_1fr]">
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2">
            {gems.data!.items.map(d => (
              <div key={d.id}>
                <DestinationCard d={d} />
                <dl className="mt-3 space-y-1.5 rounded-sm border border-line bg-white p-3.5 text-xs leading-relaxed">
                  <div><dt className="inline font-semibold text-ink">Best season: </dt><dd className="inline text-muted">{d.best_season}</dd></div>
                  {d.responsible_note && <div><dt className="inline font-semibold text-ink">Visit responsibly: </dt><dd className="inline text-muted">{d.responsible_note}</dd></div>}
                  {d.local_tip && <div><dt className="inline font-semibold text-sand-deep">Local tip: </dt><dd className="inline text-ink">{d.local_tip}</dd></div>}
                </dl>
              </div>
            ))}
          </div>
          <div className="lg:sticky lg:top-24 lg:self-start"><MapView pins={pins} height="h-96" /></div>
        </div>
      )}
      {(approved.data?.items.length ?? 0) > 0 && (
        <section className="mt-16 border-t border-line pt-12">
          <h2 className="mb-5 text-3xl">From the community</h2>
          <ul className="grid gap-5 md:grid-cols-2">
            {approved.data!.items.map(s => (
              <li key={s.id} className="editorial-card p-5">
                {s.image_url && <img src={s.image_url} alt={s.title} className="mb-4 aspect-video w-full rounded-sm object-cover" loading="lazy" />}
                <span className="eyebrow text-[10px] text-sand-deep">{label(s.kind)} · {s.district}</span>
                <h3 className="mt-1 text-2xl">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/85">{s.description}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="mt-16 border-t border-line pt-12" aria-labelledby="share-h">
        <h2 id="share-h" className="mb-2 text-3xl">Know a place worth sharing?</h2>
        <p className="mb-6 max-w-prose text-muted">{STATIC_DEMO ? 'Registered members can save suggestions for hidden destinations, experiences and events in this browser. Suggestions are not shared or published.' : 'Registered community members can suggest hidden destinations, experiences, events and recommendations. We review every submission and don’t publish sensitive locations.'}</p>
        {user ? <SubmissionForm /> : (
          <div className="rounded-sm border border-line bg-white p-6">
            <><Link to="/login" state={{ from: '/hidden-gems' }} className="font-semibold text-forest underline">Log in</Link> or <Link to="/register" className="font-semibold text-forest underline">create an account</Link> to submit a place.</>
          </div>
        )}
      </section>
    </Container>
  );
}

const INTERESTS = ['nature', 'adventure', 'food', 'culture', 'history', 'photography', 'family', 'relaxation'];
export function Planner() {
  useTitle('Trip planner');
  const { user } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const dests = useFetch(() => api<{ items: any[] }>('/destinations'));
  const [f, setF] = useState({ destination: '', days: 3, travellers: 2, budget: '', style: 'comfort' });
  const [interests, setInterests] = useState<string[]>(['nature']);
  const [plan, setPlan] = useState<any>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);

  const generate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!interests.length) return setErr('Pick at least one interest.');
    if (f.days < 1 || f.days > 14) return setErr('Choose between 1 and 14 days.');
    setBusy(true);
    try {
      setPlan(await api('/planner', { body: { destination: f.destination || undefined, days: f.days, travellers: f.travellers, budget: f.budget ? Number(f.budget) : undefined, interests, style: f.style } }));
    } catch (x) {
      setErr(x instanceof ApiError ? x.message : 'Could not build a plan');
      setPlan(null);
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!user) { toast('Log in to save your itinerary.'); return nav('/login', { state: { from: '/planner' } }); }
    setSaving(true);
    try {
      await api('/trip-plans', {
        body: {
          title: `${plan.days[0].destination} · ${f.days} days`,
          days: f.days, travellers: f.travellers, budget: f.budget ? Number(f.budget) : undefined,
          interests, style: f.style, estimated_cost: plan.estimated_cost,
          items: plan.days.flatMap((d: any) => d.items.map((i: any) => ({ day: d.day, type: i.type, id: i.id, label: i.label, cost: i.cost }))),
        },
      });
      toast('Itinerary saved to My trip plans.');
    } catch (x: any) {
      toast(x.message, 'err');
    } finally {
      setSaving(false);
    }
  };

  const pins: Pin[] = (plan?.destinations ?? []).map((d: any) => ({ id: d.id, title: d.name, lat: d.lat, lng: d.lng, kind: 'destination', href: `/explore/${d.slug}` }));
  return (
    <Container className="py-12">
      <p className="eyebrow mb-2 text-sand-deep">Itinerary Builder</p>
      <PageHead title="Trip planner" sub="Builds an itinerary from the destinations, stays and experiences actually listed on LocalLoop. No live availability or travel times are guessed." />
      <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
        <form onSubmit={generate} noValidate className="space-y-4 self-start rounded-sm border border-line bg-white p-6 shadow-xs" aria-label="Trip details">
          <Field id="p-d" label="Destination"><select id="p-d" value={f.destination} onChange={e => setF({ ...f, destination: e.target.value })} className={inputCls}><option value="">Suggest for me</option>{(dests.data?.items ?? []).map(d => <option key={d.slug} value={d.slug}>{d.name}</option>)}</select></Field>
          <div className="grid grid-cols-2 gap-3"><Field id="p-days" label="Days"><input id="p-days" type="number" min={1} max={14} value={f.days} onChange={e => setF({ ...f, days: Number(e.target.value) })} className={inputCls} /></Field><Field id="p-t" label="Travellers"><input id="p-t" type="number" min={1} max={30} value={f.travellers} onChange={e => setF({ ...f, travellers: Number(e.target.value) })} className={inputCls} /></Field></div>
          <Field id="p-b" label="Budget in ₹ (optional)"><input id="p-b" type="number" min={1000} value={f.budget} onChange={e => setF({ ...f, budget: e.target.value })} className={inputCls} /></Field>
          <Field id="p-s" label="Travel style"><select id="p-s" value={f.style} onChange={e => setF({ ...f, style: e.target.value })} className={inputCls}><option value="budget">Budget: cheapest stays</option><option value="comfort">Comfort: higher-priced stays</option><option value="immersive">Immersive: mid-range, local-run</option></select></Field>
          <fieldset><legend className="mb-1.5 text-sm font-semibold">Interests</legend><div className="flex flex-wrap gap-2">{INTERESTS.map(i => <label key={i} className={`cursor-pointer rounded-sm border px-3 py-1.5 text-sm font-semibold capitalize has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-forest ${interests.includes(i) ? 'border-forest bg-forest text-white' : 'border-line'}`}><input type="checkbox" className="sr-only" checked={interests.includes(i)} onChange={() => setInterests(a => a.includes(i) ? a.filter(x => x !== i) : [...a, i])} />{i}</label>)}</div></fieldset>
          {err && <p role="alert" className="text-sm text-danger">{err}</p>}
          <Button type="submit" className="w-full" loading={busy}>Build itinerary</Button>
        </form>
        <div>
          {!plan ? <div className="rounded-sm border border-dashed border-line bg-white p-12 text-center text-muted">Your itinerary will appear here.</div> : (
            <div aria-live="polite">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-3xl">{plan.days.length}-day itinerary</h2><p className="text-sm">Estimated cost <strong>{money(plan.estimated_cost)}</strong>{plan.within_budget === true && <span className="text-forest"> · within budget</span>}{plan.within_budget === false && <span className="text-danger"> · over budget</span>}</p></div><Button onClick={save} loading={saving} variant="ghost">Save itinerary</Button></div>
              <MapView pins={pins} height="h-64" />
              <ol className="mt-6 space-y-4">{plan.days.map((d: any) => <li key={d.day} className="rounded-sm border border-line bg-white p-5"><h3 className="text-xl">Day {d.day} · {d.destination}</h3><ul className="mt-2 divide-y divide-line text-sm">{d.items.map((i: any, k: number) => <li key={k} className="flex justify-between gap-3 py-2"><span><span className="capitalize text-muted">{i.type}</span> · {i.label}</span><span>{i.cost ? money(i.cost) : 'Free'}</span></li>)}</ul></li>)}</ol>
              <ul className="mt-4 space-y-1 text-sm text-muted">{plan.notes.map((n: string) => <li key={n}>{n}</li>)}</ul>
            </div>
          )}
        </div>
      </div>
    </Container>
  );
}

function AuthSplit({
  image,
  alt,
  caption,
  children,
}: {
  image: string;
  alt: string;
  caption: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-forest-deep lg:block">
        <img src={image} alt={alt} className="absolute inset-0 size-full object-cover" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-forest-deep/90 via-forest-deep/35 to-forest-deep/20" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <Logo light />
          <div className="max-w-md">
            <p className="eyebrow mb-2 text-sage">Karnataka, India</p>
            <p className="font-serif text-3xl leading-snug">{caption}</p>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-center bg-paper px-4 py-12 sm:px-8">
        <div className="w-full max-w-md rounded-sm border border-line bg-white p-7 shadow-sm sm:p-9">{children}</div>
      </div>
    </div>
  );
}

export function Login() {
  useTitle('Log in');
  const { setUser } = useAuth();
  const nav = useNavigate();
  const loc = useLocation() as any;
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) er.email = 'Enter a valid email address';
    if (!password) er.password = 'Enter your password';
    setErrs(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const { user } = await api('/auth/login', { body: { email, password } });
      setUser(user);
      toast(`Welcome back, ${user.full_name.split(' ')[0]}.`);
      nav(loc.state?.from ?? homeFor(user.role), { replace: true });
    } catch (x) {
      setErrs({ form: x instanceof ApiError ? x.message : 'Could not log in' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthSplit
      image="/images/destinations/coorg.jpg"
      alt="Misty coffee plantations in Coorg, Karnataka"
      caption="“Travel that stays with the people who open their doors.”"
    >
      <p className="eyebrow mb-2 text-sand-deep">Welcome Back</p>
      <h1 className="text-4xl">Log in</h1>
      <p className="mt-1.5 text-sm text-muted">Access your saved places, trip plans, or business profile.</p>
      <p className="mt-2 text-xs text-muted">Your account is available in the browser where it was created. Use a unique password.</p>
      <form onSubmit={submit} noValidate className="mt-6 space-y-4">
        <Field id="l-e" label="Email" error={errs.email}><input id="l-e" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className={inputCls} /></Field>
        <Field id="l-p" label="Password" error={errs.password}><input id="l-p" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} className={inputCls} /></Field>
        {errs.form && <p role="alert" className="text-sm text-danger">{errs.form}</p>}
        <Button type="submit" className="w-full" loading={busy}>Log in</Button>
      </form>
      <p className="mt-5 text-sm"><Link to="/forgot-password" className="text-muted underline hover:text-forest">Forgot your password?</Link></p>
      <p className="mt-2 text-sm text-muted">New here? <Link to="/register" className="font-semibold text-forest underline">Create an account</Link></p>
    </AuthSplit>
  );
}

export function Register() {
  useTitle('Create account');
  const { setUser } = useAuth();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const toast = useToast();
  const [v, setV] = useState({ full_name: '', email: '', password: '', role: sp.get('role') === 'business_owner' ? 'business_owner' : 'tourist' });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (v.full_name.trim().length < 2) er.full_name = 'Enter your name';
    if (!/^\S+@\S+\.\S+$/.test(v.email)) er.email = 'Enter a valid email address';
    if (v.password.length < 8) er.password = 'Use at least 8 characters';
    else if (!/[A-Za-z]/.test(v.password) || !/[0-9]/.test(v.password)) er.password = 'Include a letter and a number';
    setErrs(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const { user } = await api('/auth/register', { body: v });
      setUser(user);
      toast('Account created. Welcome to LocalLoop.');
      nav(user.role === 'business_owner' ? '/business/profile' : homeFor(user.role), { replace: true });
    } catch (x) {
      setErrs({ form: x instanceof ApiError ? x.message : 'Could not register' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthSplit
      image="/images/destinations/hampi.jpg"
      alt="Ancient stone ruins of Hampi at sunrise, Karnataka"
      caption="“Join travellers and local hosts shaping slower, fairer travel across Karnataka.”"
    >
      <p className="eyebrow mb-2 text-sand-deep">Join LocalLoop</p>
      <h1 className="text-4xl">Create your account</h1>
      <p className="mt-2 text-xs text-muted">Accounts are saved in this browser and do not sync to other devices. Use a unique password.</p>
      <form onSubmit={submit} noValidate className="mt-6 space-y-4">
        <fieldset className="grid grid-cols-2 gap-2.5">
          <legend className="mb-1.5 text-sm font-semibold">I am a</legend>
          {([['tourist', 'Traveller'], ['business_owner', 'Local host or business']] as const).map(([k, t]) => (
            <label
              key={k}
              className={`cursor-pointer rounded-sm border px-3 py-2.5 text-center text-sm font-semibold transition has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-forest ${
                v.role === k ? 'border-forest bg-forest text-white' : 'border-line bg-paper text-ink hover:border-forest'
              }`}
            >
              <input type="radio" name="role" value={k} checked={v.role === k} onChange={() => setV({ ...v, role: k })} className="sr-only" />
              {t}
            </label>
          ))}
        </fieldset>
        <Field id="r-n" label="Full name" error={errs.full_name}><input id="r-n" autoComplete="name" value={v.full_name} onChange={e => setV({ ...v, full_name: e.target.value })} className={inputCls} /></Field>
        <Field id="r-e" label="Email" error={errs.email}><input id="r-e" type="email" autoComplete="email" value={v.email} onChange={e => setV({ ...v, email: e.target.value })} className={inputCls} /></Field>
        <Field id="r-p" label="Password" error={errs.password} hint="At least 8 characters with a letter and a number."><input id="r-p" type="password" autoComplete="new-password" value={v.password} onChange={e => setV({ ...v, password: e.target.value })} className={inputCls} /></Field>
        {errs.form && <p role="alert" className="text-sm text-danger">{errs.form}</p>}
        <Button type="submit" className="w-full" loading={busy}>Create account</Button>
        <p className="text-xs text-muted">By signing up you agree to the <Link to="/terms" className="underline">Terms</Link> and <Link to="/privacy" className="underline">Privacy Policy</Link>.</p>
      </form>
      <p className="mt-4 text-sm text-muted">Already registered? <Link to="/login" className="font-semibold text-forest underline">Log in</Link></p>
    </AuthSplit>
  );
}

export function Forgot() {
  useTitle('Reset password');
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [stage, setStage] = useState<'ask' | 'reset' | 'done'>('ask');
  const [recoveryCode, setRecoveryCode] = useState('');
  const ask = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Enter a valid email address');
    try { const r = await api<any>('/auth/forgot', { body: { email } }); setMsg(r.message); setRecoveryCode(r.recoveryCode ?? ''); if (r.recoveryCode) setStage('reset'); }
    catch (x: any) { setErr(x.message); }
  };
  const reset = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    try { await api('/auth/reset', { body: { token: token || recoveryCode, password: pw } }); toast('Password updated. You can log in now.'); setStage('done'); }
    catch (x: any) { setErr(x.message); }
  };
  return (
    <AuthSplit
      image="/images/destinations/badami.jpg"
      alt="Red sandstone cave temples of Badami, Karnataka"
      caption="“Reset your password and pick up right where you left off.”"
    >
      <p className="eyebrow mb-2 text-sand-deep">Account Recovery</p>
      <h1 className="text-4xl">Reset your password</h1>
      {stage === 'ask' && <form onSubmit={ask} noValidate className="mt-6 space-y-4"><Field id="f-e" label="Email" error={err}><input id="f-e" type="email" value={email} onChange={e => setEmail(e.target.value)} className={inputCls} /></Field><Button type="submit" className="w-full">Generate recovery code</Button>{msg && <p role="status" className="text-sm text-muted">{msg}</p>}</form>}
      {stage === 'reset' && <form onSubmit={reset} noValidate className="mt-6 space-y-4"><p className="text-sm">{msg}</p>{recoveryCode ? <p className="rounded-sm bg-sand/20 p-3 text-xs">Recovery code for this browser: <code className="break-all">{recoveryCode}</code></p> : <Field id="f-t" label="Recovery code"><input id="f-t" value={token} onChange={e => setToken(e.target.value)} className={inputCls} /></Field>}<Field id="f-p" label="New password" error={err}><input id="f-p" type="password" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} className={inputCls} /></Field><Button type="submit" className="w-full">Set new password</Button></form>}
      {stage === 'done' && <p className="mt-6"><Link to="/login" className="font-semibold text-forest underline">Go to log in</Link></p>}
    </AuthSplit>
  );
}
export { Img };
