import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { List, Map as MapIcon, Sun, Leaf, MapPin, Clock, Users, BedDouble, Calendar, Sparkles } from 'lucide-react';
import { api, label, fmtDate, STATIC_DEMO } from '../api';
import { Container, DemoTag, Empty, ErrorBox, Field, ListSkeleton, PageHead, Skeleton, Stars, Verified, inputCls, useFetch, useTitle } from '../components/ui';
import { DestinationCard, ExperienceCard, GuideCard, HomestayCard } from '../components/Cards';
import MapView, { type Pin } from '../components/MapView';
import BookingPanel from '../components/Booking';
import { Img } from '../components/Img';
import { Reveal } from '../components/Reveal';
import { HIGHLIGHTS } from '../data/highlights';
import { SaveButton } from '../components/Save';
import { slugifyTitle } from '../photos';
import { DestinationGallery } from '../components/DestinationGallery';

function useParam() {
  const [sp, setSp] = useSearchParams();
  const get = (k: string) => sp.get(k) ?? '';
  const set = (k: string, v: string) => setSp(p => { v ? p.set(k, v) : p.delete(k); return p; }, { replace: true });
  return { get, set, sp };
}
const sel = 'w-full rounded-sm border border-line bg-white px-3 py-2.5 text-sm text-ink focus:border-forest focus:outline-none';
const qs = (o: Record<string, string>) => {
  const p = new URLSearchParams();
  Object.entries(o).forEach(([k, v]) => v && p.set(k, v));
  const s = p.toString();
  return s ? '?' + s : '';
};

export function Explore() {
  useTitle('Explore destinations');
  const { get, set } = useParam();
  const [view, setView] = useState<'list' | 'map'>('list');
  const search = get('search'), category = get('category'), district = get('district'), sort = get('sort') || 'popular';
  const all = useFetch(() => api<{ items: any[] }>('/destinations'), []);
  const list = useFetch(() => api<{ items: any[] }>('/destinations' + qs({ search, category, district, sort })), [search, category, district, sort]);
  const districts = [...new Set((all.data?.items ?? []).map(d => d.district))].sort();
  const cats = [...new Set((all.data?.items ?? []).map(d => d.category))].sort();
  const pins: Pin[] = (list.data?.items ?? []).map(d => ({
    id: d.id, title: d.name, lat: Number(d.lat), lng: Number(d.lng), kind: 'destination', href: `/explore/${d.slug}`, detail: d.district,
  }));
  return (
    <Container className="py-12">
      <p className="eyebrow mb-2 text-sand-deep">Karnataka Directory</p>
      <PageHead title="Explore destinations" sub="Search by name, filter by kind of place or district, or switch to the interactive map." />
      <form role="search" onSubmit={e => e.preventDefault()} className="mb-8 grid gap-3 rounded-sm border border-line bg-white p-5 shadow-xs sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto] lg:items-end">
        <Field id="f-search" label="Search"><input id="f-search" type="search" value={search} onChange={e => set('search', e.target.value)} placeholder="Name, district or theme" className={inputCls} /></Field>
        <Field id="f-cat" label="Category"><select id="f-cat" value={category} onChange={e => set('category', e.target.value)} className={sel}><option value="">All categories</option>{cats.map(c => <option key={c} value={c}>{label(c)}</option>)}</select></Field>
        <Field id="f-dist" label="District"><select id="f-dist" value={district} onChange={e => set('district', e.target.value)} className={sel}><option value="">All districts</option>{districts.map(c => <option key={c}>{c}</option>)}</select></Field>
        <Field id="f-sort" label="Sort by"><select id="f-sort" value={sort} onChange={e => set('sort', e.target.value)} className={sel}><option value="popular">Most popular</option><option value="name">Name A–Z</option></select></Field>
        <div className="flex rounded-sm border border-line overflow-hidden" role="group" aria-label="View">
          {([['list', List, 'List'], ['map', MapIcon, 'Map']] as const).map(([k, I, t]) => (
            <button type="button" key={k} onClick={() => setView(k)} aria-pressed={view === k} className={`flex flex-1 items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold transition ${view === k ? 'bg-forest text-white' : 'bg-white text-ink hover:bg-paper'}`}>
              <I className="size-4" aria-hidden />{t}
            </button>
          ))}
        </div>
      </form>
      {list.error ? <ErrorBox message={list.error} retry={list.reload} /> : list.loading ? <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-64" />)}</div>
        : !list.data!.items.length ? <Empty title="No destinations match those filters">Try removing a filter or searching a different name.</Empty>
        : view === 'map' ? <MapView pins={pins} height="h-[560px]" />
        : <><p className="mb-5 text-sm font-medium text-muted" aria-live="polite">{list.data!.items.length} destinations</p><div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{list.data!.items.map(d => <div key={d.id}><DestinationCard d={d} />{d.is_hidden_gem && <p className="mt-1.5 inline-block rounded-sm bg-sand/15 px-2 py-0.5 text-xs font-semibold text-sand-deep">Hidden gem</p>}</div>)}</div></>}
    </Container>
  );
}

export function DestinationDetail() {
  const { slug } = useParams();
  const { data: d, error, loading, reload } = useFetch(() => api<any>(`/destinations/${slug}`), [slug]);
  useTitle(d?.name ?? 'Destination');
  if (loading) return <Container className="py-10"><Skeleton className="h-96" /></Container>;
  if (error || !d) return <Container className="py-10"><ErrorBox message={error || 'Not found'} retry={reload} /><Link to="/explore" className="mt-4 inline-block underline">Back to destinations</Link></Container>;
  const highlights = HIGHLIGHTS[d.slug] ?? [];
  const pins: Pin[] = [{ id: d.id, title: d.name, lat: Number(d.lat), lng: Number(d.lng), kind: 'destination' }];
  return (
    <>
      <div className="relative bg-forest-deep">
        <Img slug={d.slug} src={d.images[0]?.url} alt={d.images[0]?.alt ?? d.name} tone={d.category} ratio="aspect-[21/9] max-h-[500px]" eager />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-forest-deep/85 via-forest-deep/25 to-transparent" />
        <div className="absolute right-4 top-4 z-10"><SaveButton type="destination" id={d.id} name={d.name} /></div>
        <Container className="relative">
          <div className="absolute bottom-8 left-4 right-4 text-white sm:left-6 lg:left-8">
            <nav aria-label="Breadcrumb" className="mb-2 text-xs font-semibold uppercase tracking-widest text-sage">
              <Link to="/explore" className="hover:text-white underline underline-offset-4">Destinations</Link> / {d.district}
            </nav>
            <h1 className="text-4xl text-white sm:text-6xl">{d.name}</h1>
          </div>
        </Container>
      </div>
      <DestinationGallery name={d.name} images={d.images ?? []} />
      <Container className="py-12">
        <div className="grid gap-12 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-muted">
              <MapPin className="size-4 text-sand-deep" aria-hidden />
              {d.district} district · <span className="capitalize">{d.category}</span>
              {d.is_hidden_gem && <span className="rounded-sm bg-sand/15 px-2 py-0.5 text-xs font-semibold text-sand-deep">Hidden gem</span>}
            </p>
            <p className="mt-5 max-w-prose font-serif text-2xl leading-relaxed text-ink">{d.tagline}. {d.description}</p>
            <dl className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-sm border border-line bg-white p-5"><dt className="flex items-center gap-2 text-sm font-semibold text-ink"><Sun className="size-4 text-sand-deep" aria-hidden />Best time to visit</dt><dd className="mt-1.5 text-sm leading-relaxed text-muted">{d.best_season}</dd></div>
              <div className="rounded-sm border border-line bg-white p-5"><dt className="flex items-center gap-2 text-sm font-semibold text-ink"><Leaf className="size-4 text-forest" aria-hidden />Travel responsibly</dt><dd className="mt-1.5 text-sm leading-relaxed text-muted">{d.responsible_note ?? 'Respect local customs and leave no waste.'}</dd></div>
              {d.local_tip && <div className="rounded-sm border border-line bg-cream/60 p-5 sm:col-span-2"><dt className="eyebrow text-sand-deep">Local tip</dt><dd className="mt-1.5 text-sm leading-relaxed text-ink">{d.local_tip}</dd></div>}
            </dl>
          </div>
          <div className="lg:sticky lg:top-24 lg:self-start">
            <MapView pins={pins} height="h-80" />
            <p className="mt-2.5 text-xs text-muted">{d.coordinates_note}. Not an exact property address.</p>
          </div>
        </div>
        {highlights.length > 0 && (
          <Reveal>
            <section className="mt-16 border-t border-line pt-10" aria-labelledby="local-highlights">
              <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="eyebrow mb-2 text-sand-deep">Make a day of it</p>
                  <h2 id="local-highlights" className="text-3xl sm:text-4xl">Places to see around {d.name}</h2>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">A few local highlights to help you shape your visit. Check opening hours, access and weather before setting out.</p>
                </div>
                <span className="rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-muted">{highlights.length} local highlights</span>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {highlights.map((spot, i) => (
                  <Reveal key={spot.name} delay={i * 0.06}>
                    <article className="editorial-card group h-full overflow-hidden">
                      <div className="destination-art">
                        <Img slug={spot.image} alt={`${spot.name}, a local highlight near ${d.name}`} ratio="aspect-[4/3]" />
                      </div>
                      <div className="p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="eyebrow text-[10px] text-sand-deep">{spot.kind}</span>
                          <span className="rounded-full bg-cream px-2.5 py-1 text-[10px] font-semibold text-forest">{spot.bestFor}</span>
                        </div>
                        <h3 className="mt-2 text-xl">{spot.name}</h3>
                        <p className="mt-2 min-h-16 text-sm leading-relaxed text-muted">{spot.note}</p>
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${spot.name}, ${d.name}, Karnataka`)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-forest underline underline-offset-4 hover:text-sand-deep"
                        >
                          Open map <MapPin className="size-3.5" aria-hidden />
                        </a>
                      </div>
                    </article>
                  </Reveal>
                ))}
              </div>
            </section>
          </Reveal>
        )}
        {d.homestays.length > 0 && (
          <Reveal>
            <section className="mt-16 border-t border-line pt-10" aria-labelledby="local-stays">
              <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <div><p className="eyebrow mb-2 text-sand-deep">Stay a little longer</p><h2 id="local-stays" className="text-3xl sm:text-4xl">Homestays in {d.name}</h2></div>
                <Link to={`/homestays?destination=${d.slug}`} className="text-sm font-semibold text-forest underline underline-offset-4">See all stays</Link>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{d.homestays.map((h: any) => <HomestayCard key={h.id} h={h} />)}</div>
            </section>
          </Reveal>
        )}
        {d.guides.length > 0 && (
          <Reveal>
            <section className="mt-16 border-t border-line pt-10" aria-labelledby="local-guides">
              <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <div><p className="eyebrow mb-2 text-sand-deep">Know the ground</p><h2 id="local-guides" className="text-3xl sm:text-4xl">Local guides</h2></div>
                <Link to={`/guides?destination=${d.slug}`} className="text-sm font-semibold text-forest underline underline-offset-4">Meet all guides</Link>
              </div>
              <div className="grid gap-5 md:grid-cols-2">{d.guides.map((g: any) => <GuideCard key={g.id} g={g} />)}</div>
            </section>
          </Reveal>
        )}
        {d.experiences.length > 0 && (
          <Reveal>
            <section className="mt-16 border-t border-line pt-10" aria-labelledby="local-experiences">
              <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <div><p className="eyebrow mb-2 text-sand-deep">Do more than just visit</p><h2 id="local-experiences" className="text-3xl sm:text-4xl">Experiences in {d.name}</h2></div>
                <Link to={`/experiences?destination=${d.slug}`} className="text-sm font-semibold text-forest underline underline-offset-4">Browse experiences</Link>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{d.experiences.map((e: any) => <ExperienceCard key={e.id} e={e} />)}</div>
            </section>
          </Reveal>
        )}
      </Container>
    </>
  );
}

export function Homestays() {
  useTitle('Homestays');
  const { get, set } = useParam();
  const f = { search: get('search'), destination: get('destination'), guests: get('guests'), checkIn: get('checkIn'), checkOut: get('checkOut'), maxPrice: get('maxPrice'), sort: get('sort') || 'price_asc' };
  const dests = useFetch(() => api<{ items: any[] }>('/destinations'), []);
  const list = useFetch(() => api<{ items: any[] }>('/homestays' + qs(f)), [JSON.stringify(f)]);
  return (
    <Container className="py-12">
      <p className="eyebrow mb-2 text-sand-deep">Local Hospitality</p>
      <PageHead title="Homestays" sub={STATIC_DEMO ? 'Sample listings and prices only. Live dates and booking availability are not available in this demo.' : 'Rooms, cottages and estate bungalows run by local hosts. Add dates to check availability.'} />
      <form role="search" onSubmit={e => e.preventDefault()} className="mb-8 grid gap-3 rounded-sm border border-line bg-white p-5 shadow-xs sm:grid-cols-3 lg:grid-cols-6 lg:items-end">
        <Field id="h-s" label="Search"><input id="h-s" type="search" value={f.search} onChange={e => set('search', e.target.value)} placeholder="Name or area" className={inputCls} /></Field>
        <Field id="h-d" label="Destination"><select id="h-d" value={f.destination} onChange={e => set('destination', e.target.value)} className={sel}><option value="">Anywhere</option>{(dests.data?.items ?? []).map(d => <option key={d.slug} value={d.slug}>{d.name}</option>)}</select></Field>
        {!STATIC_DEMO && <>
          <Field id="h-in" label="Check-in"><input id="h-in" type="date" value={f.checkIn} onChange={e => set('checkIn', e.target.value)} className={inputCls} /></Field>
          <Field id="h-out" label="Check-out"><input id="h-out" type="date" value={f.checkOut} min={f.checkIn} onChange={e => set('checkOut', e.target.value)} className={inputCls} /></Field>
        </>}
        <Field id="h-g" label="Guests"><input id="h-g" type="number" min={1} max={30} value={f.guests} onChange={e => set('guests', e.target.value)} className={inputCls} /></Field>
        <Field id="h-sort" label="Sort"><select id="h-sort" value={f.sort} onChange={e => set('sort', e.target.value)} className={sel}><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option><option value="rating">Top rated</option></select></Field>
      </form>
      {list.error ? <ErrorBox message={list.error} retry={list.reload} /> : list.loading ? <ListSkeleton n={3} /> : !list.data!.items.length ? <Empty title="No homestays found">{STATIC_DEMO ? 'Try another search or destination.' : 'Try different dates or fewer guests.'}</Empty>
        : <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.data!.items.map(h => <HomestayCard key={h.id} h={h} />)}</div>}
    </Container>
  );
}

export function HomestayDetail() {
  const { id } = useParams();
  const { data: h, error, loading, reload } = useFetch(() => api<any>(`/homestays/${id}`), [id]);
  useTitle(h?.title ?? 'Homestay');
  if (loading) return <Container className="py-10"><Skeleton className="h-96" /></Container>;
  if (error || !h) return <Container className="py-10"><ErrorBox message={error || 'Not found'} retry={reload} /></Container>;
  return (
    <Container className="py-12">
      <nav aria-label="Breadcrumb" className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted">
        <Link to="/homestays" className="hover:text-forest underline underline-offset-4">Homestays</Link> / {h.destination_name}
      </nav>
      <div className="relative">
        <Img slug={slugifyTitle(h.title)} fallbackSlug={h.destination_slug} src={h.image_url} alt={h.title} tone="nature" ratio="aspect-[21/9] max-h-[460px]" className="rounded-sm" eager />
        <div className="absolute right-4 top-4"><SaveButton type="homestay" id={h.id} name={h.title} /></div>
      </div>
      <div className="mt-10 grid gap-12 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <div className="flex flex-wrap items-center gap-3"><h1 className="text-4xl sm:text-5xl">{h.title}</h1>{h.is_demo && <DemoTag />}</div>
          <p className="mt-2.5 flex flex-wrap items-center gap-3 text-muted">
            <span className="flex items-center gap-1.5"><MapPin className="size-4 text-sand-deep" aria-hidden /><Link className="underline hover:text-forest" to={`/explore/${h.destination_slug}`}>{h.destination_name}</Link>, {h.district}</span>
            {h.avg_rating != null && <Stars value={h.avg_rating} count={h.review_count} />}
          </p>
          <p className="mt-6 max-w-prose text-lg leading-relaxed text-ink/90">{h.description}</p>
          <div className="mt-6 flex flex-wrap gap-6 border-y border-line py-4 text-sm font-medium text-ink">
            <span className="flex items-center gap-2"><Users className="size-4 text-forest" aria-hidden />Up to {h.max_guests} guests</span>
            <span className="flex items-center gap-2"><BedDouble className="size-4 text-forest" aria-hidden />{h.bedrooms} bedroom{h.bedrooms === 1 ? '' : 's'}</span>
          </div>
          <h2 className="mt-10 text-3xl">Amenities</h2>
          <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">{(h.amenities ?? []).map((a: string) => <li key={a} className="rounded-sm border border-line bg-white px-4 py-2.5 text-sm font-medium">{a}</li>)}</ul>
          {h.held_ranges.length > 0 && <><h2 className="mt-10 text-3xl">Already booked</h2><ul className="mt-3 space-y-1 text-sm text-muted">{h.held_ranges.map((r: any) => <li key={r.start_date}>{fmtDate(r.start_date)} to {fmtDate(r.end_date)}</li>)}</ul></>}
          <h2 className="mt-10 text-3xl">Reviews</h2>
          {h.reviews.length ? <ul className="mt-4 space-y-4">{h.reviews.map((r: any, i: number) => <li key={i} className="rounded-sm border border-line bg-white p-5"><Stars value={r.rating} /><p className="mt-2 text-ink/90">{r.body}</p><p className="mt-2 text-xs text-muted">{r.full_name}, {fmtDate(String(r.created_at).slice(0, 10))}. Verified completed stay.</p></li>)}</ul> : <p className="mt-2 text-sm text-muted">No reviews yet. Only guests with a completed stay can review.</p>}
        </div>
        <BookingPanel kind="homestay" id={h.id} price={h.price_per_night} unit="per night" maxGuests={h.max_guests} held={h.held_ranges} />
      </div>
    </Container>
  );
}

export function Guides() {
  useTitle('Local guides');
  const { get, set } = useParam();
  const f = { search: get('search'), destination: get('destination'), language: get('language'), date: get('date') };
  const dests = useFetch(() => api<{ items: any[] }>('/destinations'), []);
  const list = useFetch(() => api<{ items: any[] }>('/guides' + qs(f)), [JSON.stringify(f)]);
  return (
    <Container className="py-12">
      <p className="eyebrow mb-2 text-sand-deep">Resident Experts</p>
      <PageHead title="Local guides" sub={STATIC_DEMO ? 'Sample guide profiles only. Booking availability is not checked in this demo.' : 'Guides who live in the destinations they show you.'} />
      <form role="search" onSubmit={e => e.preventDefault()} className="mb-8 grid gap-3 rounded-sm border border-line bg-white p-5 shadow-xs sm:grid-cols-4 sm:items-end">
        <Field id="g-s" label="Search"><input id="g-s" type="search" value={f.search} onChange={e => set('search', e.target.value)} placeholder="Name or speciality" className={inputCls} /></Field>
        <Field id="g-d" label="Destination"><select id="g-d" value={f.destination} onChange={e => set('destination', e.target.value)} className={sel}><option value="">Anywhere</option>{(dests.data?.items ?? []).map(d => <option key={d.slug} value={d.slug}>{d.name}</option>)}</select></Field>
        <Field id="g-l" label="Language"><select id="g-l" value={f.language} onChange={e => set('language', e.target.value)} className={sel}><option value="">Any</option>{['English', 'Kannada', 'Hindi', 'Kodava', 'Konkani'].map(l => <option key={l}>{l}</option>)}</select></Field>
        {!STATIC_DEMO && <Field id="g-date" label="Available on"><input id="g-date" type="date" value={f.date} onChange={e => set('date', e.target.value)} className={inputCls} /></Field>}
      </form>
      {list.error ? <ErrorBox message={list.error} retry={list.reload} /> : list.loading ? <ListSkeleton /> : !list.data!.items.length ? <Empty title="No guides match">{STATIC_DEMO ? 'Try another language or destination.' : 'Try another language or date.'}</Empty> : <div className="grid gap-5 md:grid-cols-2">{list.data!.items.map(g => <GuideCard key={g.id} g={g} />)}</div>}
    </Container>
  );
}

export function GuideDetail() {
  const { id } = useParams();
  const { data: g, error, loading, reload } = useFetch(() => api<any>(`/guides/${id}`), [id]);
  useTitle(g?.display_name ?? 'Guide');
  if (loading) return <Container className="py-10"><Skeleton className="h-96" /></Container>;
  if (error || !g) return <Container className="py-10"><ErrorBox message={error || 'Not found'} retry={reload} /></Container>;
  return (
    <Container className="py-12">
      <nav aria-label="Breadcrumb" className="mb-6 text-xs font-semibold uppercase tracking-widest text-muted">
        <Link to="/guides" className="hover:text-forest underline underline-offset-4">Local guides</Link> / {g.destination_name}
      </nav>
      <div className="grid gap-12 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <div className="flex flex-wrap items-center gap-4">
            {g.avatar_url ? (
              <img src={g.avatar_url} alt={g.display_name} className="size-20 rounded-full object-cover border border-line" />
            ) : (
              <div className="grid size-20 place-items-center rounded-full bg-forest font-serif text-3xl text-white ring-4 ring-cream" aria-hidden>
                {g.display_name.replace('Demo Guide — ', '')[0]}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-3"><h1 className="text-4xl sm:text-5xl">{g.display_name}</h1>{g.is_demo && <DemoTag />}</div>
              <p className="mt-2 flex flex-wrap items-center gap-3 text-muted">
                <span className="flex items-center gap-1"><MapPin className="size-4 text-sand-deep" aria-hidden />{g.destination_name}</span>
                <Verified v={g.verification} />
                {g.avg_rating != null && <Stars value={g.avg_rating} count={g.review_count} />}
              </p>
            </div>
          </div>
          <p className="mt-6 max-w-prose text-lg leading-relaxed text-ink/90">{g.bio}</p>
          <dl className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-sm border border-line bg-white p-4"><dt className="eyebrow text-muted">Languages</dt><dd className="mt-1.5 text-sm font-medium">{g.languages.join(', ')}</dd></div>
            <div className="rounded-sm border border-line bg-white p-4"><dt className="eyebrow text-muted">Specialisms</dt><dd className="mt-1.5 text-sm font-medium">{g.specializations.join(', ')}</dd></div>
            <div className="rounded-sm border border-line bg-white p-4"><dt className="eyebrow text-muted">Experience</dt><dd className="mt-1.5 text-sm font-medium">{g.years_experience} years</dd></div>
          </dl>
          {STATIC_DEMO
            ? <p className="mt-5 flex items-center gap-2 text-sm text-muted"><Calendar className="size-4 text-forest" aria-hidden />Availability is not checked in this demo.</p>
            : <p className="mt-5 flex items-center gap-2 text-sm text-muted"><Calendar className="size-4 text-forest" aria-hidden />Open on {g.available_days.length} upcoming days. The booking form checks every day you select.</p>}
          <h2 className="mt-10 text-3xl">Reviews</h2>
          {g.reviews.length ? <ul className="mt-4 space-y-4">{g.reviews.map((r: any, i: number) => <li key={i} className="rounded-sm border border-line bg-white p-5"><Stars value={r.rating} /><p className="mt-2">{r.body}</p><p className="mt-2 text-xs text-muted">{r.full_name}. Verified completed booking.</p></li>)}</ul> : <p className="mt-2 text-sm text-muted">No reviews yet.</p>}
        </div>
        <BookingPanel kind="guide" id={g.id} price={g.price_per_day} unit="per day" maxGuests={20} availableDays={g.available_days} />
      </div>
    </Container>
  );
}

export function Experiences() {
  useTitle('Cultural experiences');
  const { get, set } = useParam();
  const f = { search: get('search'), category: get('category'), destination: get('destination') };
  const list = useFetch(() => api<{ items: any[] }>('/experiences' + qs(f)), [JSON.stringify(f)]);
  const cats = ['plantation', 'cooking', 'pottery', 'village_walk', 'food', 'craft', 'performing_arts', 'nature_walk'];
  return (
    <Container className="py-12">
      <p className="eyebrow mb-2 text-sand-deep">Hands-on Culture</p>
      <PageHead title="Cultural experiences" sub="Coffee estates, kitchens, workshops and village walks hosted by local people." />
      <form role="search" onSubmit={e => e.preventDefault()} className="mb-8 grid gap-3 rounded-sm border border-line bg-white p-5 shadow-xs sm:grid-cols-2 sm:items-end">
        <Field id="e-s" label="Search"><input id="e-s" type="search" value={f.search} onChange={e => set('search', e.target.value)} placeholder="Cooking, pottery, coffee..." className={inputCls} /></Field>
        <Field id="e-c" label="Type"><select id="e-c" value={f.category} onChange={e => set('category', e.target.value)} className={sel}><option value="">All types</option>{cats.map(c => <option key={c} value={c}>{label(c)}</option>)}</select></Field>
      </form>
      {list.error ? <ErrorBox message={list.error} retry={list.reload} /> : list.loading ? <ListSkeleton /> : !list.data!.items.length ? <Empty title="No experiences found" /> : <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{list.data!.items.map(e => <ExperienceCard key={e.id} e={e} />)}</div>}
    </Container>
  );
}

export function ExperienceDetail() {
  const { id } = useParams();
  const { data: e, error, loading, reload } = useFetch(() => api<any>(`/experiences/${id}`), [id]);
  useTitle(e?.title ?? 'Experience');
  if (loading) return <Container className="py-10"><Skeleton className="h-96" /></Container>;
  if (error || !e) return <Container className="py-10"><ErrorBox message={error || 'Not found'} retry={reload} /></Container>;
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return (
    <Container className="py-12">
      <nav aria-label="Breadcrumb" className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted">
        <Link to="/experiences" className="hover:text-forest underline underline-offset-4">Experiences</Link> / {e.destination_name}
      </nav>
      <div className="grid gap-12 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <div className="relative mb-8">
            <Img slug={(e.destination_slug ?? '') + e.category} fallbackSlug={e.category} src={e.image_url} alt={e.title} tone="culture" ratio="aspect-[16/8]" className="rounded-sm" eager />
            <div className="absolute right-4 top-4"><SaveButton type="experience" id={e.id} name={e.title} /></div>
          </div>
          <span className="eyebrow inline-flex items-center gap-1.5 text-sand-deep"><Sparkles className="size-3.5" aria-hidden />{label(e.category)}</span>
          <div className="mt-2 flex flex-wrap items-center gap-3"><h1 className="text-4xl sm:text-5xl">{e.title}</h1>{e.is_demo && <DemoTag />}</div>
          <p className="mt-2.5 flex flex-wrap items-center gap-2 text-muted">
            Hosted by <strong className="text-ink">{e.provider_name}</strong> · <Link className="underline hover:text-forest" to={`/explore/${e.destination_slug}`}>{e.destination_name}</Link>
            {e.avg_rating != null && <Stars value={e.avg_rating} count={e.review_count} />}
          </p>
          <p className="mt-6 max-w-prose text-lg leading-relaxed text-ink/90">{e.description}</p>
          <dl className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-sm border border-line bg-white p-4"><dt className="flex items-center gap-1.5 text-sm font-semibold"><Clock className="size-4 text-forest" aria-hidden />Duration</dt><dd className="mt-1 text-sm text-muted">{Number(e.duration_hours)} hours</dd></div>
            <div className="rounded-sm border border-line bg-white p-4"><dt className="flex items-center gap-1.5 text-sm font-semibold"><Users className="size-4 text-forest" aria-hidden />Capacity</dt><dd className="mt-1 text-sm text-muted">{e.capacity} guests per day</dd></div>
            <div className="rounded-sm border border-line bg-white p-4"><dt className="text-sm font-semibold">Runs on</dt><dd className="mt-1 text-sm text-muted">{e.available_days.length === 7 ? 'Every day' : e.available_days.map((d: number) => days[d]).join(', ')}</dd></div>
          </dl>
          <h2 className="mt-10 text-3xl">Reviews</h2>
          {e.reviews.length ? <ul className="mt-4 space-y-4">{e.reviews.map((r: any, i: number) => <li key={i} className="rounded-sm border border-line bg-white p-5"><Stars value={r.rating} /><p className="mt-2">{r.body}</p><p className="mt-2 text-xs text-muted">{r.full_name}. Verified completed booking.</p></li>)}</ul> : <p className="mt-2 text-sm text-muted">No reviews yet.</p>}
        </div>
        <BookingPanel kind="experience" id={e.id} price={e.price_per_person} unit="per person" maxGuests={e.capacity} runsOn={e.available_days} />
      </div>
    </Container>
  );
}

export function Businesses() {
  useTitle('Local businesses');
  const { get, set } = useParam();
  const category = get('category');
  const list = useFetch(() => api<{ items: any[] }>('/businesses' + qs({ category })), [category]);
  const cats = ['food', 'handicrafts', 'art_culture', 'local_shopping', 'traditional_activities', 'tourism_services'];
  return (
    <Container className="py-12">
      <p className="eyebrow mb-2 text-sand-deep">Community Enterprise</p>
      <PageHead title="Local businesses" sub="Kitchens, craft cooperatives and small services that keep tourism revenue in the community." action={<Link to="/register?role=business_owner" className="rounded-sm bg-forest px-4 py-2 text-sm font-semibold text-white hover:bg-forest-deep">List your business</Link>} />
      <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Category">
        {['', ...cats].map(c => (
          <button key={c} onClick={() => set('category', c)} aria-pressed={category === c} className={`rounded-sm border px-3.5 py-2 text-sm font-semibold transition ${category === c ? 'border-forest bg-forest text-white' : 'border-line bg-white text-ink hover:border-forest'}`}>
            {c ? label(c) : 'All'}
          </button>
        ))}
      </div>
      {list.error ? <ErrorBox message={list.error} retry={list.reload} /> : list.loading ? <ListSkeleton /> : !list.data!.items.length ? <Empty title="No businesses in this category yet" /> : (
        <ul className="grid gap-5 md:grid-cols-2">
          {list.data!.items.map(b => (
            <li key={b.id} className="editorial-card p-6">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-2xl"><Link className="hover:text-forest" to={`/businesses/${b.id}`}>{b.name}</Link></h2>
                {b.is_demo && <DemoTag />}
              </div>
              <p className="mt-1 text-sm font-medium text-sand-deep">{label(b.category)} · {b.destination_name}</p>
              <p className="mt-3 text-sm leading-relaxed text-ink/85">{b.description}</p>
              <div className="mt-4 flex items-center justify-between border-t border-line/70 pt-3">
                <Verified v={b.verification} />
                <Link className="text-sm font-semibold text-forest underline underline-offset-4 hover:text-sand-deep" to={`/businesses/${b.id}`}>View details</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Container>
  );
}

export function BusinessDetail() {
  const { id } = useParams();
  const { data: b, error, loading, reload } = useFetch(() => api<any>(`/businesses/${id}`), [id]);
  useTitle(b?.name ?? 'Business');
  if (loading) return <Container className="py-10"><Skeleton className="h-64" /></Container>;
  if (error || !b) return <Container className="py-10"><ErrorBox message={error || 'Not found'} retry={reload} /></Container>;
  return (
    <Container className="max-w-3xl py-12">
      <nav aria-label="Breadcrumb" className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted">
        <Link to="/businesses" className="hover:text-forest underline underline-offset-4">Local businesses</Link> / {b.destination_name}
      </nav>
      <div className="flex flex-wrap items-center gap-3"><h1 className="text-4xl sm:text-5xl">{b.name}</h1>{b.is_demo && <DemoTag />}</div>
      <p className="mt-2 text-muted">{label(b.category)} · {b.destination_name}</p>
      <div className="mt-3"><Verified v={b.verification} /></div>
      <p className="mt-6 text-lg leading-relaxed text-ink/90">{b.description}</p>
      <dl className="mt-8 space-y-2 rounded-sm border border-line bg-white p-6 text-sm">
        {b.address && <div><dt className="inline font-semibold">Address: </dt><dd className="inline">{b.address}</dd></div>}
        {b.contact_phone && <div><dt className="inline font-semibold">Phone: </dt><dd className="inline">{b.contact_phone}</dd></div>}
        {b.contact_email && <div><dt className="inline font-semibold">Email: </dt><dd className="inline">{b.contact_email}</dd></div>}
        {!b.address && !b.contact_phone && !b.contact_email && <p className="text-muted">This business has not added contact details yet.</p>}
      </dl>
    </Container>
  );
}
