import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, STATIC_DEMO } from '../api';
import { Button, Container, DemoTag, ErrorBox, Field, Skeleton, inputCls, useFetch, useTitle } from '../components/ui';
import { useToast } from '../toast';
import { Home, Compass, Utensils, Palette, ShieldCheck } from 'lucide-react';

const Prose = ({ title, children }: { title: string; children: React.ReactNode }) => {
  useTitle(title);
  return (
    <Container className="max-w-3xl py-14">
      <h1 className="text-5xl">{title}</h1>
      <div className="mt-6 space-y-4 text-lg leading-relaxed text-ink/90 [&_h2]:mt-8 [&_h2]:text-3xl [&_a]:text-forest [&_a]:underline">{children}</div>
    </Container>
  );
};

export const About = () => (
  <Prose title="About LocalLoop">
    <p>LocalLoop helps travellers experience Karnataka through the people who live there: homestay hosts, guides, artisans, home cooks and small businesses.</p>
    <p>Most travel sites concentrate demand on a handful of famous places. We start from the other end: lesser-known destinations, local ownership, and responsible-travel guidance on every listing.</p>
    <h2>How it works</h2>
    <p>{STATIC_DEMO ? 'The public demo is read-only: browse sample destinations, listings and maps, or build an itinerary from the bundled data. Accounts, bookings and submissions are disabled.' : 'You send a booking request. The host accepts or declines, and you see the status in your dashboard. LocalLoop does not take payments in this prototype. Payment is arranged directly with the host after acceptance.'}</p>
    <h2>About this project</h2>
    <p>LocalLoop is a VTU 3rd semester community project. {STATIC_DEMO ? <>All listings shown are <DemoTag /> sample records, not real providers.</> : <>All providers shown are <DemoTag /> demonstration records unless clearly marked otherwise. They are not real, verified businesses.</>}</p>
    <p><Link to="/planner">Try the trip planner</Link>{!STATIC_DEMO && <> or <Link to="/register?role=business_owner">list your business</Link></>}.</p>
  </Prose>
);

export function Community() {
  useTitle('Community impact');
  const { data, error, reload } = useFetch(() => api<any>('/impact'));
  const pillars = [
    [Home, 'Homestay owners', 'Families opening spare rooms or estate cottages keep direct control over pricing, dates, and guest requests.'],
    [Compass, 'Local guides', 'Resident naturalists, temple historians, and storytellers set their own daily rates and available calendar.'],
    [Palette, 'Artisans & cooperatives', 'Craft studios and banana-fibre or pottery workshops connect directly with visitors who want to learn.'],
    [Utensils, 'Traditional food makers', 'Home kitchens and regional eateries share authentic Karnataka culinary traditions without middlemen.'],
    [ShieldCheck, 'Responsible tourism', 'Hidden gems are reviewed by moderators before publication, and sensitive ecological sites are left off the map.'],
  ] as const;

  return (
    <>
      <section className="border-b border-line bg-white py-14 sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div>
            <p className="eyebrow mb-3 text-sand-deep">Community-First Tourism</p>
            <h1 className="text-4xl sm:text-6xl">Community impact</h1>
            <p className="mt-4 max-w-prose text-lg leading-relaxed text-muted">
              {STATIC_DEMO ? 'These counts come from a bundled sample snapshot, not live activity. No jobs or income figures are inferred from the sample records.' : 'We only report what the platform can actually measure. We don’t claim jobs created or income generated until real bookings and payments exist to back those numbers.'}
            </p>
          </div>
          <div className="overflow-hidden rounded-sm border border-line">
            <img src="/images/community/artisan-community.jpg" alt="Local artisans and craftspeople in Karnataka" className="aspect-[16/10] w-full object-cover" />
          </div>
        </Container>
      </section>

      <Container className="py-14">
        <h2 className="text-3xl">What the platform holds today</h2>
        {error ? <div className="mt-6"><ErrorBox message={error} retry={reload} /></div> : !data ? <Skeleton className="mt-6 h-32" /> : (
          <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-line bg-line md:grid-cols-3 lg:grid-cols-5">
            {[
              ['Published businesses', data.businesses],
              ['Published guides', data.guides],
              ['Destinations', data.destinations],
              ['Hidden gems', data.hidden_gems],
              ['Booking requests', data.booking_requests],
            ].map(([l, v]) => (
              <div key={l as string} className="bg-white p-6">
                <dd className="font-serif text-5xl text-forest">{v}</dd>
                <dt className="mt-1.5 text-sm text-muted">{l}</dt>
              </div>
            ))}
          </dl>
        )}
        {data?.is_sample_data && (
          <p className="mt-4 flex items-center gap-2 text-sm text-muted">
            <DemoTag />Includes {data.demo_listings} seeded demonstration listings. They are not real businesses.
          </p>
        )}

        <h2 className="mt-16 text-3xl">Who LocalLoop supports</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {pillars.map(([Icon, title, desc]) => (
            <div key={title} className="editorial-card p-6">
              <Icon className="size-6 text-forest" aria-hidden />
              <h3 className="mt-3 text-xl">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-14 rounded-sm border border-line bg-cream/60 p-8">
          <h2 className="text-3xl">What we hold ourselves to</h2>
          <ul className="mt-4 list-disc space-y-2.5 pl-5 text-base leading-relaxed text-ink/90">
            <li>Hosts are local residents and keep what they earn. LocalLoop charges no commission in this prototype.</li>
            <li>Hidden places are reviewed before publication, and sensitive sites are left out.</li>
            <li>Every destination page carries a note on travelling responsibly.</li>
          </ul>
        </div>
      </Container>
    </>
  );
}

export function Contact() {
  useTitle('Contact');
  const toast = useToast();
  const [v, setV] = useState({ name: '', email: '', message: '' });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (v.name.trim().length < 2) er.name = 'Enter your name';
    if (!/^\S+@\S+\.\S+$/.test(v.email)) er.email = 'Enter a valid email address';
    if (v.message.trim().length < 10) er.message = 'Write at least 10 characters';
    setErrs(er);
    if (Object.keys(er).length) return;
    setSent(true);
    toast('Thanks. This prototype has no mail service, so your message was not sent anywhere.');
  };
  return (
    <Container className="max-w-xl py-14">
      <p className="eyebrow mb-2 text-sand-deep">Get in Touch</p>
      <h1 className="text-5xl">Contact</h1>
      <p className="mt-3 text-muted">This is a student prototype. The form validates input but no email service is connected, so messages are not delivered.</p>
      {sent ? <p className="mt-6 rounded-sm border border-line bg-white p-5">Form checked. Nothing was sent, as no mail service is configured.</p> : (
        <form onSubmit={submit} noValidate className="mt-6 space-y-4 rounded-sm border border-line bg-white p-6">
          <Field id="c-n" label="Name" error={errs.name}><input id="c-n" value={v.name} onChange={e => setV({ ...v, name: e.target.value })} className={inputCls} /></Field>
          <Field id="c-e" label="Email" error={errs.email}><input id="c-e" type="email" value={v.email} onChange={e => setV({ ...v, email: e.target.value })} className={inputCls} /></Field>
          <Field id="c-m" label="Message" error={errs.message}><textarea id="c-m" rows={5} value={v.message} onChange={e => setV({ ...v, message: e.target.value })} className={inputCls} /></Field>
          <Button type="submit">Send message</Button>
        </form>
      )}
    </Container>
  );
}

export const Terms = () => (
  <Prose title="Terms and conditions">
    <p>This is a prototype built for academic purposes. These terms are a plain-language placeholder and are not legal advice. A production service would need them reviewed by a lawyer.</p>
    <h2>Using LocalLoop</h2><p>You must give accurate information and keep your password private. Booking requests are requests, not guarantees: a host may decline.</p>
    <h2>Payments</h2><p>LocalLoop does not process payments. Any payment is agreed directly between you and the host.</p>
    <h2>Content</h2><p>Reviews and submissions are moderated. We may remove content that is inaccurate, unsafe or disrespectful to communities.</p>
  </Prose>
);
export const Privacy = () => (
  <Prose title="Privacy policy">
    <p>This is a prototype policy, not legal advice.</p>
    <h2>What we store</h2><p>Your name, email, a bcrypt hash of your password (never the password itself), your bookings, wishlist, reviews and submissions.</p>
    <h2>Who sees it</h2><p>Hosts see the name and booking details of people who request their listings. Other users can’t read your bookings. Approved reviews show your name.</p>
    <h2>Cookies</h2><p>One essential, HTTP-only session cookie keeps you logged in. We use no advertising or tracking cookies.</p>
  </Prose>
);
export const NotFound = () => {
  useTitle('Page not found');
  return (
    <Container className="py-24 text-center">
      <p className="eyebrow mb-2 text-sand-deep">404</p>
      <h1 className="text-6xl">Page not found</h1>
      <p className="mt-3 text-muted">That page doesn’t exist or has moved.</p>
      <Link to="/" className="mt-6 inline-block rounded-sm bg-forest px-6 py-3 text-sm font-semibold text-white hover:bg-forest-deep">Back to home</Link>
    </Container>
  );
};
