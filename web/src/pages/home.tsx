import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, CalendarDays, Users, MapPin, ArrowRight, Compass, Sparkles, Languages, Waves, Trees, Landmark, Coffee } from 'lucide-react';
import { api, todayISO, addDays, label, STATIC_DEMO } from '../api';
import { Container, DemoTag, ErrorBox, Skeleton, useFetch, useTitle } from '../components/ui';
import { Img } from '../components/Img';
import { Reveal } from '../components/Reveal';
import { DestinationCard, ExperienceCard, GuideCard, HomestayCard } from '../components/Cards';

const TABS = [
  ['destinations', 'Destinations'],
  ['homestays', 'Homestays'],
  ['experiences', 'Experiences'],
  ['guides', 'Local guides'],
] as const;
type Tab = typeof TABS[number][0];

const EXP_CATS = ['plantation', 'cooking', 'pottery', 'village_walk', 'food', 'craft', 'nature_walk'];
const LANGUAGES = ['English', 'Kannada', 'Hindi', 'Kodava', 'Konkani'];

function SearchBox({ names }: { names: string[] }) {
  const nav = useNavigate();
  const [tab, setTab] = useState<Tab>('destinations');
  const [where, setWhere] = useState('');
  const [inD, setIn] = useState('');
  const [outD, setOut] = useState('');
  const [guests, setGuests] = useState(2);
  const [expType, setExpType] = useState('');
  const [lang, setLang] = useState('');
  const [err, setErr] = useState('');

  const go = (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (inD && inD < todayISO()) return setErr('Check-in cannot be in the past.');
    if (tab === 'homestays' && inD && outD && outD <= inD) return setErr('Check-out must be after check-in.');
    const p = new URLSearchParams();
    if (where.trim()) p.set('search', where.trim());
    if (tab === 'homestays') {
      if (inD) p.set('checkIn', inD);
      if (outD) p.set('checkOut', outD);
      p.set('guests', String(guests));
    } else if (tab === 'experiences') {
      if (expType) p.set('category', expType);
    } else if (tab === 'guides') {
      if (inD) p.set('date', inD);
      if (lang) p.set('language', lang);
    }
    nav(`/${tab === 'destinations' ? 'explore' : tab === 'guides' ? 'guides' : tab}?${p}`);
  };

  const field = 'flex items-center gap-2.5 border-b border-line py-2.5 sm:border-b-0 sm:border-r sm:px-4 sm:last:border-r-0';
  const placeholder =
    tab === 'destinations'
      ? 'Where to? e.g. Coorg, Hampi'
      : tab === 'homestays'
        ? 'Where to? e.g. Gokarna'
        : tab === 'experiences'
          ? 'Where to? e.g. Udupi'
          : 'Where to? e.g. Badami';

  return (
    <form onSubmit={go} role="search" aria-label="Search LocalLoop" className="mt-8 max-w-4xl rounded-sm border border-white/20 bg-white text-ink shadow-2xl">
      <div role="tablist" aria-label="Search category" className="flex overflow-x-auto border-b border-line bg-paper/60">
        {TABS.map(([k, t]) => (
          <button
            type="button"
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => { setTab(k); setErr(''); }}
            className={`relative whitespace-nowrap px-5 py-3.5 text-sm font-semibold transition-colors ${
              tab === k ? 'text-forest' : 'text-muted hover:text-ink'
            }`}
          >
            {t}
            {tab === k && (
              <motion.span
                layoutId="hero-search-tab"
                className="absolute inset-x-0 bottom-0 h-0.5 bg-forest"
                transition={{ duration: 0.2 }}
              />
            )}
          </button>
        ))}
      </div>

      <div className="grid gap-1 p-3.5 sm:grid-cols-[1.5fr_1fr_1fr_auto] sm:items-center lg:grid-cols-[1.5fr_1fr_1fr_.8fr_auto]">
        <label className={field}>
          <MapPin className="size-4 shrink-0 text-sand-deep" aria-hidden />
          <span className="sr-only">Location</span>
          <input
            list="dest-names"
            value={where}
            onChange={e => setWhere(e.target.value)}
            placeholder={placeholder}
            className="w-full bg-transparent text-sm text-ink placeholder:text-muted-soft focus:outline-none"
          />
        </label>

        {!STATIC_DEMO && (
          <label className={field}>
            <CalendarDays className="size-4 shrink-0 text-forest" aria-hidden />
            <span className="sr-only">{tab === 'homestays' ? 'Check-in' : 'Date'}</span>
            <input
              type="date"
              min={todayISO()}
              value={inD}
              onChange={e => { setIn(e.target.value); if (outD && outD <= e.target.value) setOut(''); }}
              className="w-full bg-transparent text-sm text-ink focus:outline-none"
            />
          </label>
        )}

        {tab === 'homestays' ? (
          <>
            {!STATIC_DEMO && (
              <label className={field}>
                <CalendarDays className="size-4 shrink-0 text-forest" aria-hidden />
                <span className="sr-only">Check-out</span>
                <input
                  type="date"
                  min={inD ? addDays(inD, 1) : todayISO()}
                  value={outD}
                  onChange={e => setOut(e.target.value)}
                  className="w-full bg-transparent text-sm text-ink focus:outline-none"
                />
              </label>
            )}
            <label className={field}>
              <Users className="size-4 shrink-0 text-forest" aria-hidden />
              <span className="sr-only">Guests</span>
              <input
                type="number"
                min={1}
                max={30}
                value={guests}
                onChange={e => setGuests(Math.max(1, Number(e.target.value)))}
                className="w-full bg-transparent text-sm text-ink focus:outline-none"
              />
            </label>
          </>
        ) : tab === 'experiences' ? (
          <label className={`${field} lg:col-span-2`}>
            <Sparkles className="size-4 shrink-0 text-forest" aria-hidden />
            <span className="sr-only">Experience type</span>
            <select
              value={expType}
              onChange={e => setExpType(e.target.value)}
              className="w-full bg-transparent text-sm text-ink focus:outline-none"
            >
              <option value="">All experience types</option>
              {EXP_CATS.map(c => <option key={c} value={c}>{label(c)}</option>)}
            </select>
          </label>
        ) : tab === 'guides' ? (
          <label className={`${field} lg:col-span-2`}>
            <Languages className="size-4 shrink-0 text-forest" aria-hidden />
            <span className="sr-only">Language</span>
            <select
              value={lang}
              onChange={e => setLang(e.target.value)}
              className="w-full bg-transparent text-sm text-ink focus:outline-none"
            >
              <option value="">Any language</option>
              {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </label>
        ) : (
          <div className={`${field} hidden text-xs text-muted lg:flex lg:col-span-2`}>
            <span>Across 17+ curated Karnataka places</span>
          </div>
        )}

        <button
          type="submit"
          className="mt-2 inline-flex items-center justify-center gap-2 rounded-sm bg-forest px-6 py-3 text-sm font-semibold text-white transition hover:bg-forest-deep active:scale-[0.98] sm:mt-0"
        >
          <Search className="size-4" aria-hidden />
          Search
        </button>
      </div>
      <datalist id="dest-names">{names.map(n => <option key={n} value={n} />)}</datalist>
      {err && <p role="alert" className="px-4 pb-3 text-sm font-medium text-danger">{err}</p>}
    </form>
  );
}

const FEATURED_ORDER = ['coorg', 'hampi', 'gokarna', 'chikmagalur', 'mysuru', 'udupi', 'badami', 'sakleshpur', 'murudeshwar', 'halebidu', 'bidar', 'kabini'];
const TRIP_MOODS = [
  { title: 'Salt-air mornings', subtitle: 'Coast & temple towns', category: 'coast', image: 'gokarna', Icon: Waves },
  { title: 'Coffee-country slowdowns', subtitle: 'Estates & misty hills', category: 'nature', image: 'coorg', Icon: Coffee },
  { title: 'Stories in stone', subtitle: 'Heritage & living culture', category: 'heritage', image: 'hampi', Icon: Landmark },
  { title: 'Into the green', subtitle: 'Forest & river escapes', category: 'wildlife', image: 'dandeli', Icon: Trees },
];

export default function Home() {
  useTitle('Discover local Karnataka');
  const dests = useFetch(() => api<{ items: any[] }>('/destinations?hidden=false'));
  const gems = useFetch(() => api<{ items: any[] }>('/destinations?hidden=true'));
  const exps = useFetch(() => api<{ items: any[] }>('/experiences'));
  const stays = useFetch(() => api<{ items: any[] }>('/homestays?sort=rating'));
  const guides = useFetch(() => api<{ items: any[] }>('/guides'));
  const impact = useFetch(() => api<any>('/impact'));

  const featured = FEATURED_ORDER
    .map(slug => (dests.data?.items ?? []).find(d => d.slug === slug))
    .filter(Boolean);
  const placeCount = (dests.data?.items.length ?? 0) + (gems.data?.items.length ?? 0);

  const sect = 'py-20 sm:py-24';

  return (
    <>
      {/* 1. CINEMATIC HERO */}
      <section className="on-dark relative overflow-hidden bg-forest-deep text-white">
        <img
          src="/images/hero/karnataka-hero.jpg"
          alt="Misty Western Ghats mountains and coffee plantations in Karnataka at dawn"
          className="absolute inset-0 size-full object-cover object-center"
          fetchPriority="high"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-forest-deep/90 via-forest-deep/65 to-forest-deep/35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-forest-deep/70 to-transparent"
        />
        <Container className="relative py-20 sm:py-28 lg:py-32">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <p className="eyebrow mb-4 inline-flex items-center gap-2 text-cream">
              <Compass className="size-3.5 text-sand" aria-hidden />
              COMMUNITY-POWERED TRAVEL ACROSS KARNATAKA
            </p>
            <h1 className="max-w-3xl text-5xl leading-[1.04] tracking-tight sm:text-6xl lg:text-7xl">
              Discover the places that feel like home.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
              Explore hidden destinations, stay with local hosts, meet passionate guides, and experience the culture that makes every place unique.
            </p>
          </motion.div>
          <SearchBox names={(dests.data?.items ?? []).map(d => d.name)} />
        </Container>
      </section>

      <section className="border-b border-line bg-white" aria-label="LocalLoop at a glance">
        <Container className="grid grid-cols-2 divide-x divide-line py-5 sm:grid-cols-4">
          {[
            [placeCount || '—', 'places to discover'],
            [stays.data?.items.length || '—', 'local stays'],
            [exps.data?.items.length || '—', 'hands-on experiences'],
            [guides.data?.items.length || '—', 'resident guides'],
          ].map(([value, name]) => (
            <div key={name} className="px-3 text-center first:pl-0 last:pr-0 sm:px-5">
              <p className="font-serif text-2xl font-semibold text-forest sm:text-3xl">{value}</p>
              <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[.12em] text-muted sm:text-xs">{name}</p>
            </div>
          ))}
        </Container>
      </section>

      {/* 2. FEATURED DESTINATIONS */}
      <section className={sect} aria-labelledby="dest-h">
        <Container>
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
            <div>
              <p className="eyebrow mb-2 text-sand-deep">Curated Destinations</p>
              <h2 id="dest-h" className="text-4xl sm:text-5xl">Where Karnataka begins</h2>
              <p className="mt-2.5 max-w-lg text-muted">
                From the coast to the Deccan plateau, find places best seen through the people who live there.
              </p>
            </div>
            <Link to="/explore" className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest transition hover:text-sand-deep">
              All destinations <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          {dests.error ? (
            <ErrorBox message={dests.error} retry={dests.reload} />
          ) : dests.loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-72" />)}
            </div>
          ) : (
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-12">
              {featured.map((d, i) => (
                <Reveal
                  key={d.id}
                  delay={(i % 4) * 0.045}
                  className={i === 0 ? 'lg:col-span-6 lg:row-span-2' : i < 5 ? 'lg:col-span-3' : 'lg:col-span-4'}
                >
                  <DestinationCard d={d} tall={i === 0} />
                </Reveal>
              ))}
            </div>
          )}
        </Container>
      </section>

      <section className="border-y border-line bg-cream/55 py-16 sm:py-20" aria-labelledby="mood-h">
        <Container>
          <Reveal className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-2 text-sand-deep">Pick your pace</p>
              <h2 id="mood-h" className="text-4xl sm:text-5xl">What are you in the mood for?</h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">Start with a feeling. We’ll show you the Karnataka places that fit.</p>
            </div>
            <Link to="/explore" className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest underline underline-offset-4">Browse every place <ArrowRight className="size-4" aria-hidden /></Link>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TRIP_MOODS.map(({ title, subtitle, category, image, Icon }, i) => (
              <Reveal key={category} delay={i * 0.07}>
                <Link to={`/explore?category=${category}`} className="group relative block overflow-hidden rounded-sm bg-forest text-white shadow-sm">
                  <Img slug={image} alt={subtitle} tone={category} ratio="aspect-[5/4]" className="opacity-80 transition-opacity duration-500 group-hover:opacity-100" />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/95 via-forest-deep/10 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5">
                    <span className="mb-3 grid size-9 place-items-center rounded-full border border-white/35 bg-white/10 backdrop-blur"><Icon className="size-4" aria-hidden /></span>
                    <h3 className="text-2xl text-white">{title}</h3>
                    <p className="mt-1 text-xs font-medium text-white/80">{subtitle}</p>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-amber-warm">Find your place <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden /></span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* 3. HIDDEN GEMS */}
      <section className="on-dark bg-forest py-20 text-white sm:py-24" aria-labelledby="gems-h">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[0.9fr_1.4fr] lg:items-start">
            <div className="lg:sticky lg:top-24">
              <p className="eyebrow mb-3 text-sage">Off the beaten route</p>
              <h2 id="gems-h" className="text-4xl sm:text-5xl">
                Some of the best places aren’t on every map.
              </h2>
              <p className="mt-4 max-w-md text-base leading-relaxed text-white/80">
                Quieter villages, stepped temple tanks, and misty ridges suggested by the community. Every submission is reviewed before it appears, and we leave out places that cannot cope with crowds.
              </p>
              <Link
                to="/hidden-gems"
                className="mt-7 inline-flex items-center gap-2 rounded-sm bg-amber-warm px-6 py-3 text-sm font-semibold text-forest-deep transition hover:brightness-95"
              >
                Discover more <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>

            {gems.error ? (
              <ErrorBox message={gems.error} retry={gems.reload} />
            ) : gems.loading ? (
              <div className="grid gap-5 sm:grid-cols-2"><Skeleton className="h-64" /><Skeleton className="h-64" /></div>
            ) : (
              <div className="grid gap-6">
                {(gems.data?.items ?? []).map(g => (
                  <Link
                    key={g.id}
                    to={`/explore/${g.slug}`}
                    className="group grid overflow-hidden rounded-sm border border-white/15 bg-forest-deep/60 transition hover:border-sand/60 sm:grid-cols-[220px_1fr]"
                  >
                    <Img
                      slug={g.slug}
                      src={g.image_url}
                      alt={`${g.name} in ${g.district}`}
                      tone={g.category}
                      ratio="aspect-[4/3] sm:aspect-auto sm:h-full"
                    />
                    <div className="flex flex-col justify-between p-5">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="eyebrow text-[10px] text-sage">{g.district} district</span>
                          <span className="rounded-sm border border-white/20 px-2 py-0.5 text-[11px] font-medium text-amber-warm">
                            Best: {g.best_season}
                          </span>
                        </div>
                        <h3 className="mt-2 font-serif text-2xl text-white group-hover:text-amber-warm transition-colors">{g.name}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-white/80">
                          {g.local_tip ?? g.responsible_note ?? g.tagline}
                        </p>
                      </div>
                      <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-sage group-hover:text-white">
                        Read local notes <ArrowRight className="size-3.5" aria-hidden />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </Container>
      </section>

      {/* 4. EXPERIENCES */}
      <section className={sect} aria-labelledby="exp-h">
        <Container>
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
            <div>
              <p className="eyebrow mb-2 text-sand-deep">Hands-on Culture</p>
              <h2 id="exp-h" className="text-4xl sm:text-5xl">Spend a few hours with a local</h2>
              <p className="mt-2.5 max-w-lg text-muted">
                Coffee walks, traditional kitchens, craft cooperatives and village trails hosted by the people who do the work.
              </p>
            </div>
            <Link to="/experiences" className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest transition hover:text-sand-deep">
              All experiences <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          {exps.loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-80" />)}
            </div>
          ) : exps.error ? (
            <ErrorBox message={exps.error} retry={exps.reload} />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {(exps.data?.items ?? []).slice(0, 4).map(e => <ExperienceCard key={e.id} e={e} />)}
            </div>
          )}
        </Container>
      </section>

      {/* 5. HOMESTAYS */}
      <section className="border-y border-line bg-cream/65 py-20 sm:py-24" aria-labelledby="stays-h">
        <Container>
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
            <div>
              <p className="eyebrow mb-2 text-sand-deep">Hospitality</p>
              <h2 id="stays-h" className="text-4xl sm:text-5xl">Stay in a local home</h2>
              <p className="mt-2.5 max-w-lg text-muted">
                Estate bungalows, courtyard rooms and coastal cottages. Hosts reply to each booking request personally.
              </p>
            </div>
            <Link to="/homestays" className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest transition hover:text-sand-deep">
              All homestays <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          {stays.loading ? (
            <div className="grid gap-6 md:grid-cols-3">
              {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-80" />)}
            </div>
          ) : stays.error ? (
            <ErrorBox message={stays.error} retry={stays.reload} />
          ) : (
            <div className="grid gap-6 md:grid-cols-3">
              {(stays.data?.items ?? []).slice(0, 3).map(h => <HomestayCard key={h.id} h={h} />)}
            </div>
          )}
        </Container>
      </section>

      {/* 6. LOCAL GUIDES */}
      <section className={sect} aria-labelledby="guides-h">
        <Container>
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
            <div>
              <p className="eyebrow mb-2 text-sand-deep">Local Knowledge</p>
              <h2 id="guides-h" className="text-4xl sm:text-5xl">Guides who know the ground</h2>
              <p className="mt-2.5 max-w-lg text-muted">
                Resident storytellers, naturalists and heritage walkers with clear languages, specialisms and open dates.
              </p>
            </div>
            <Link to="/guides" className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest transition hover:text-sand-deep">
              All guides <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          {guides.loading ? (
            <div className="grid gap-4 md:grid-cols-2">
              {Array.from({ length: 2 }, (_, i) => <Skeleton key={i} className="h-44" />)}
            </div>
          ) : guides.error ? (
            <ErrorBox message={guides.error} retry={guides.reload} />
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {(guides.data?.items ?? []).slice(0, 4).map(g => <GuideCard key={g.id} g={g} />)}
            </div>
          )}
        </Container>
      </section>

      {/* 7. COMMUNITY IMPACT */}
      <section className="border-t border-line bg-white py-20 sm:py-24" aria-labelledby="impact-h">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:items-center">
            <div>
              <p className="eyebrow mb-2 text-sand-deep">Transparent Metrics</p>
              <h2 id="impact-h" className="text-4xl sm:text-5xl">What the platform holds today</h2>
              <p className="mt-3 max-w-md text-muted leading-relaxed">
                {STATIC_DEMO ? 'Counts from the bundled sample snapshot; no live database is connected.' : 'Live counts from the LocalLoop database. We never invent income or employment figures we cannot verify.'}
              </p>
              {impact.data?.is_sample_data && (
                <p className="mt-4 flex items-center gap-2 text-xs text-muted">
                  <DemoTag /> Counts include seeded demonstration records.
                </p>
              )}
              <Link
                to="/community"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-forest underline underline-offset-4 hover:text-sand-deep"
              >
                How we think about community impact <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>

            {impact.loading ? (
              <Skeleton className="h-36" />
            ) : impact.error ? (
              <ErrorBox message={impact.error} retry={impact.reload} />
            ) : impact.data && (
              <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-line bg-line">
                {[
                  ['Approved local businesses', impact.data.businesses],
                  ['Published local guides', impact.data.guides],
                  ['Active destinations', impact.data.destinations],
                  ['Booking requests', impact.data.booking_requests],
                ].map(([l, v]) => (
                  <div key={l as string} className="bg-paper p-7">
                    <dd className="font-serif text-5xl font-medium text-forest">{v}</dd>
                    <dt className="mt-1.5 text-sm font-medium text-muted">{l}</dt>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </Container>
      </section>

      {/* 8. FINAL CTA */}
      <section className="on-dark relative overflow-hidden bg-forest-deep py-24 text-center text-white sm:py-28">
        <img
          src="/images/community/cta-western-ghats.jpg"
          alt="Green Western Ghats hills in Karnataka"
          className="absolute inset-0 size-full object-cover opacity-40"
          loading="lazy"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-forest-deep/70" />
        <Container className="relative">
          <p className="eyebrow mb-3 text-sage">Start Your Journey</p>
          <h2 className="mx-auto max-w-2xl text-4xl sm:text-5xl lg:text-6xl">
            Your next favourite place is closer than you think.
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-base text-white/85">
            Discover authentic homestays, local experiences and community-stewarded destinations across Karnataka.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/explore"
              className="inline-flex items-center gap-2 rounded-sm bg-amber-warm px-7 py-3.5 text-sm font-semibold text-forest-deep transition hover:brightness-95"
            >
              Explore Karnataka <ArrowRight className="size-4" aria-hidden />
            </Link>
            {!STATIC_DEMO && <Link
              to="/register?role=business_owner"
              className="inline-flex items-center gap-2 rounded-sm border border-white/40 bg-white/10 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
            >
              Become a local partner
            </Link>}
          </div>
        </Container>
      </section>
    </>
  );
}
export { Img };
