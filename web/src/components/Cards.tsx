import { Link } from 'react-router-dom';
import { Clock, MapPin, Users, ArrowUpRight, BedDouble } from 'lucide-react';
import { Img } from './Img';
import { SaveButton } from './Save';
import { DemoTag, Stars, Verified } from './ui';
import { label, money } from '../api';
import { slugifyTitle } from '../photos';

export function DestinationCard({ d, tall }: { d: any; tall?: boolean }) {
  return (
    <article className="group relative flex flex-col">
      <Link to={`/explore/${d.slug}`} className="block overflow-hidden rounded-sm" aria-label={`${d.name}, ${d.district}. View details`}>
        <Img
          slug={d.slug}
          src={d.image_url}
          alt={d.image_alt ?? `${d.name} in ${d.district}, Karnataka`}
          tone={d.category}
          ratio={tall ? 'aspect-[4/5]' : 'aspect-[4/3]'}
          className="rounded-sm"
        />
      </Link>
      <div className="absolute right-3 top-3 z-10"><SaveButton type="destination" id={d.id} name={d.name} /></div>
      <div className="pt-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-2xl text-ink transition-colors group-hover:text-forest">
            <Link to={`/explore/${d.slug}`}>{d.name}</Link>
          </h3>
          <span className="eyebrow text-[10px] text-sand-deep">{d.category}</span>
        </div>
        <p className="mt-0.5 text-xs font-medium text-muted">{d.district} district</p>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink/80">{d.tagline}</p>
        <Link
          to={`/explore/${d.slug}`}
          className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-forest transition-colors hover:text-sand-deep"
        >
          Explore {d.name}
          <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
        </Link>
      </div>
    </article>
  );
}

export function HomestayCard({ h }: { h: any }) {
  const titleSlug = slugifyTitle(h.title);
  return (
    <article className="editorial-card group relative flex flex-col overflow-hidden">
      <Link to={`/homestays/${h.id}`} className="block overflow-hidden" aria-label={`${h.title}. View details`}>
        <Img
          slug={titleSlug}
          fallbackSlug={h.destination_slug ?? h.id}
          src={h.image_url}
          alt={h.image_alt ?? `${h.title} in ${h.destination_name}`}
          tone="nature"
          ratio="aspect-[16/10]"
        />
      </Link>
      <div className="absolute right-3 top-3 z-10"><SaveButton type="homestay" id={h.id} name={h.title} /></div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-xl leading-snug text-ink transition-colors group-hover:text-forest">
            <Link to={`/homestays/${h.id}`}>{h.title}</Link>
          </h3>
          {h.avg_rating != null && <Stars value={h.avg_rating} count={h.review_count} />}
        </div>
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted">
          <MapPin className="size-3.5 shrink-0 text-sand-deep" aria-hidden />
          {h.destination_name}, {h.district}
        </p>
        <p className="mt-2 flex items-center gap-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1"><Users className="size-3.5" aria-hidden />Up to {h.max_guests} guests</span>
          {h.bedrooms != null && <span className="inline-flex items-center gap-1"><BedDouble className="size-3.5" aria-hidden />{h.bedrooms} {h.bedrooms === 1 ? 'bedroom' : 'bedrooms'}</span>}
        </p>
        {h.amenities && h.amenities.length > 0 && (
          <p className="mt-2 line-clamp-1 text-xs text-muted">{h.amenities.slice(0, 3).join(' · ')}</p>
        )}
        <div className="mt-auto flex items-end justify-between border-t border-line/70 pt-4 mt-4">
          <div>
            <p className="text-ink">
              <strong className="font-serif text-2xl font-semibold">{money(h.price_per_night)}</strong>{' '}
              <span className="text-xs text-muted">/ night</span>
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            {h.available === true && <span className="text-xs font-semibold text-forest">Free for your dates</span>}
            {h.available === false && <span className="text-xs font-semibold text-danger">Held for your dates</span>}
            {h.is_demo && <DemoTag />}
          </div>
        </div>
        <Link
          to={`/homestays/${h.id}`}
          className="mt-3 inline-flex items-center justify-between rounded-sm border border-line bg-paper px-3.5 py-2 text-sm font-semibold text-forest transition hover:border-forest hover:bg-forest hover:text-white"
        >
          <span>View stay</span>
          <ArrowUpRight className="size-4" aria-hidden />
        </Link>
      </div>
    </article>
  );
}

export function ExperienceCard({ e }: { e: any }) {
  return (
    <article className="editorial-card group relative flex flex-col overflow-hidden">
      <Link to={`/experiences/${e.id}`} className="block overflow-hidden" aria-label={`${e.title}. View details`}>
        <Img
          slug={(e.destination_slug ?? '') + e.category}
          fallbackSlug={e.category}
          src={e.image_url}
          alt={e.image_alt ?? `${e.title} in ${e.destination_name}`}
          tone="culture"
          ratio="aspect-[16/10]"
        />
      </Link>
      <div className="absolute right-3 top-3 z-10"><SaveButton type="experience" id={e.id} name={e.title} /></div>
      <div className="flex flex-1 flex-col p-5">
        <span className="eyebrow text-[10px] text-sand-deep">{label(e.category)}</span>
        <h3 className="mt-1 text-xl leading-snug text-ink transition-colors group-hover:text-forest">
          <Link to={`/experiences/${e.id}`}>{e.title}</Link>
        </h3>
        <p className="mt-1 text-sm text-muted">by {e.provider_name} · {e.destination_name}</p>
        <p className="mt-3 flex items-center gap-4 text-xs font-medium text-muted">
          <span className="flex items-center gap-1"><Clock className="size-3.5 text-forest" aria-hidden />{Number(e.duration_hours)} hrs</span>
          <span className="flex items-center gap-1"><Users className="size-3.5 text-forest" aria-hidden />Up to {e.capacity}</span>
        </p>
        <div className="mt-auto flex items-end justify-between border-t border-line/70 pt-4 mt-4">
          <p><strong className="font-serif text-2xl font-semibold text-ink">{money(e.price_per_person)}</strong> <span className="text-xs text-muted">/ person</span></p>
          {e.is_demo && <DemoTag />}
        </div>
        <Link
          to={`/experiences/${e.id}`}
          className="mt-3 rounded-sm bg-forest py-2.5 text-center text-sm font-semibold text-white transition hover:bg-forest-deep"
        >
          View experience
        </Link>
      </div>
    </article>
  );
}

export function GuideCard({ g }: { g: any }) {
  const initial = g.display_name.replace('Demo Guide — ', '')[0];
  return (
    <article className="editorial-card group relative flex flex-col gap-4 p-5 sm:flex-row">
      {g.avatar_url ? (
        <img src={g.avatar_url} alt={g.display_name} className="size-16 shrink-0 rounded-full object-cover border border-line" loading="lazy" />
      ) : (
        <div className="grid size-16 shrink-0 place-items-center rounded-full bg-forest font-serif text-2xl text-white ring-4 ring-cream" aria-hidden>
          {initial}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-xl text-ink transition-colors group-hover:text-forest">
              <Link to={`/guides/${g.id}`}>{g.display_name}</Link>
            </h3>
            <p className="mt-0.5 flex items-center gap-1 text-sm text-muted">
              <MapPin className="size-3.5 text-sand-deep" aria-hidden />{g.destination_name}
            </p>
          </div>
          {g.is_demo && <DemoTag />}
        </div>
        <div className="mt-3 space-y-1 text-sm text-ink/85">
          <p><span className="font-semibold text-ink">Languages:</span> {g.languages.join(', ')}</p>
          <p><span className="font-semibold text-ink">Speciality:</span> {g.specializations.join(', ')} · {g.years_experience} yrs exp.</p>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3">
          <div>
            <strong className="font-serif text-xl text-ink">{money(g.price_per_day)}</strong>
            <span className="text-xs text-muted"> / day</span>
          </div>
          <div className="flex items-center gap-3">
            <Verified v={g.verification} />
            {g.avg_rating != null && <Stars value={g.avg_rating} count={g.review_count} />}
            <Link to={`/guides/${g.id}`} className="text-sm font-semibold text-forest underline underline-offset-4 hover:text-sand-deep">
              View profile
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
export { label };
