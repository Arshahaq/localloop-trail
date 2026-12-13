import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Button, Container, ErrorBox, Field, Skeleton, inputCls, useFetch, useTitle } from '../components/ui';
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
    <p>Explore Karnataka, plan a trip, create a traveller account, or register as a local business. Contact providers directly to confirm details and availability before travelling.</p>
    <h2>About this project</h2>
    <p>LocalLoop is a VTU 3rd semester community project. Please confirm provider information and travel conditions before making plans.</p>
    <p><Link to="/planner">Try the trip planner</Link> or <Link to="/register?role=business_owner">list your business</Link>.</p>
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
              Explore destinations, business profiles and local experiences across Karnataka. Confirm current details directly with providers.
            </p>
          </div>
          <div className="overflow-hidden rounded-sm border border-line">
            <img src="/images/community/artisan-community.jpg" alt="Local artisans and craftspeople in Karnataka" className="aspect-[16/10] w-full object-cover" />
          </div>
        </Container>
      </section>

      <Container className="py-14">
        <h2 className="text-3xl">What you can explore</h2>
        {error ? <div className="mt-6"><ErrorBox message={error} retry={reload} /></div> : !data ? <Skeleton className="mt-6 h-32" /> : (
          <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-line bg-line md:grid-cols-3 lg:grid-cols-5">
            {[
              ['Business profiles', data.businesses],
              ['Guide profiles', data.guides],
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
            <li>We aim to connect travellers with local hosts and keep travel spending within communities.</li>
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
    toast('Your message was not sent because email delivery is not connected.');
  };
  return (
    <Container className="max-w-xl py-14">
      <p className="eyebrow mb-2 text-sand-deep">Get in Touch</p>
      <h1 className="text-5xl">Contact</h1>
      <p className="mt-3 text-muted">Email delivery is not connected, so this form cannot send messages yet.</p>
      {sent ? <p className="mt-6 rounded-sm border border-line bg-white p-5">Your message was not sent because email delivery is not connected.</p> : (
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
    <p>These terms are a plain-language overview and are not legal advice.</p>
    <h2>Using LocalLoop</h2><p>You must give accurate information and keep your password private. Booking requests are requests, not guarantees: a host may decline.</p>
    <h2>Payments</h2><p>LocalLoop does not process payments. Any payment is agreed directly between you and the host.</p>
    <h2>Content</h2><p>Do not submit private information. Community suggestions saved from this site are not publicly shared.</p>
  </Prose>
);
export const Privacy = () => (
  <Prose title="Privacy policy">
    <p>This policy explains what this website stores in your browser.</p>
    <h2>What we store</h2><p>Account details, password hashes, business profiles, trip plans, wishlists and suggestions are stored in this browser only. They are not shared across devices and may be removed by clearing this site’s browser data.</p>
    <h2>Passwords</h2><p>Passwords are salted and hashed before storage, but browser-based accounts are not suitable for sensitive or reused passwords. Choose a unique password.</p>
    <h2>Bookings and messages</h2><p>Booking requests and contact messages are not sent from this website. Do not enter sensitive personal information.</p>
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
