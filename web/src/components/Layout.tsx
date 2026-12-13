import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ChevronDown, Bell, LogOut, LayoutDashboard, Compass } from 'lucide-react';
import { useAuth, homeFor } from '../auth';
import { api, STATIC_DEMO } from '../api';
import { Container } from './ui';
import { PHOTO_ATTRIBUTIONS } from '../photos';

const links = [
  ['/explore', 'Explore'],
  ['/homestays', 'Homestays'],
  ['/guides', 'Local Guides'],
  ['/experiences', 'Experiences'],
  ['/hidden-gems', 'Hidden Gems'],
  ['/community', 'Community'],
] as const;

export const Logo = ({ light }: { light?: boolean }) => (
  <Link
    to="/"
    className={`group inline-flex items-center gap-2.5 font-serif text-2xl font-semibold tracking-tight transition ${light ? 'text-white' : 'text-forest'}`}
    aria-label="LocalLoop home"
  >
    <svg viewBox="0 0 36 36" className="size-8 shrink-0 transition-transform duration-500 group-hover:rotate-12" aria-hidden>
      <circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.25" />
      <path d="M18 6.5a11.5 11.5 0 1 0 11.5 11.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M18 11.5a6.5 6.5 0 1 0 6.5 6.5" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="27.2" cy="8.8" r="3" fill="#C77C5A" />
    </svg>
    <span>LocalLoop</span>
  </Link>
);

function ProfileMenu() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  // Fetch the unread count on mount and when the menu opens, never when it closes (avoids racing logout).
  useEffect(() => {
    if (!first.current && !open) return;
    first.current = false;
    api<{ unread: number }>('/notifications').then(r => setUnread(r.unread)).catch(() => {});
  }, [open]);

  useEffect(() => {
    const out = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', out);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', esc); };
  }, []);

  if (!user) return null;
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2 rounded-sm border border-line bg-white px-3 py-1.5 text-sm font-semibold text-ink transition hover:border-forest"
      >
        <span className="grid size-6 place-items-center rounded-full bg-forest text-xs font-bold text-white" aria-hidden>
          {user.full_name[0]}
        </span>
        <span className="hidden sm:inline max-w-28 truncate">{user.full_name}</span>
        {unread > 0 && (
          <span className="rounded-full bg-sand/20 px-1.5 py-0.5 text-[11px] font-bold text-sand-deep" aria-label={`${unread} unread notifications`}>
            {unread}
          </span>
        )}
        <ChevronDown className={`size-4 text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-50 mt-2 w-56 rounded-sm border border-line bg-white p-1.5 shadow-xl">
          <div className="border-b border-line px-3 py-2 mb-1">
            <p className="truncate text-xs font-semibold text-ink">{user.full_name}</p>
            <p className="truncate text-[11px] capitalize text-muted">{user.role.replace('_', ' ')}</p>
          </div>
          <Link role="menuitem" to={homeFor(user.role)} onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-sm px-3 py-2 text-sm text-ink transition hover:bg-paper">
            <LayoutDashboard className="size-4 text-forest" aria-hidden />Dashboard
          </Link>
          <Link role="menuitem" to="/dashboard/notifications" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-sm px-3 py-2 text-sm text-ink transition hover:bg-paper">
            <Bell className="size-4 text-forest" aria-hidden />Notifications
          </Link>
          <button
            role="menuitem"
            onClick={async () => { setOpen(false); nav('/'); await logout(); }}
            className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm text-ink transition hover:bg-paper"
          >
            <LogOut className="size-4 text-muted" aria-hidden />Log out
          </button>
        </div>
      )}
    </div>
  );
}

function Nav() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);

  const cls = ({ isActive }: { isActive: boolean }) =>
    `relative py-1 text-[13.5px] font-semibold tracking-wide transition-colors ${
      isActive
        ? 'text-forest after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-sand'
        : 'text-ink/75 hover:text-forest'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/92 backdrop-blur-md">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Logo />
        <nav aria-label="Main" className="hidden lg:flex items-center gap-7">
          {links.map(([to, t]) => (
            <NavLink key={to} to={to} className={cls}>{t}</NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2.5">
          {STATIC_DEMO ? <span className="rounded-sm border border-line bg-white px-3 py-1.5 text-xs font-semibold text-forest">Demo preview</span> : user ? <ProfileMenu /> : (
            <div className="hidden sm:flex items-center gap-2">
              <Link to="/login" className="px-3.5 py-2 text-sm font-semibold text-ink/85 transition hover:text-forest">Log in</Link>
              <Link to="/register" className="rounded-sm bg-forest px-4 py-2 text-sm font-semibold text-white transition hover:bg-forest-deep active:scale-[0.98]">Sign up</Link>
            </div>
          )}
          <button
            className="lg:hidden rounded-sm border border-line bg-white p-2 text-ink transition hover:border-forest"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen(o => !o)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </Container>
      {open && (
        <nav id="mobile-menu" aria-label="Mobile" className="lg:hidden border-t border-line bg-paper">
          <Container className="flex flex-col py-3">
            {links.map(([to, t]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => `border-b border-line/70 py-3 text-base font-semibold transition ${isActive ? 'text-forest' : 'text-ink/85'}`}
              >
                {t}
              </NavLink>
            ))}
            {!user && !STATIC_DEMO && (
              <div className="flex gap-2.5 pt-4 pb-2">
                <Link to="/login" className="flex-1 rounded-sm border border-line bg-white py-2.5 text-center text-sm font-semibold text-ink">Log in</Link>
                <Link to="/register" className="flex-1 rounded-sm bg-forest py-2.5 text-center text-sm font-semibold text-white">Sign up</Link>
              </div>
            )}
          </Container>
        </nav>
      )}
    </header>
  );
}

function Footer() {
  const col = (t: string, items: [string, string][]) => (
    <div>
      <h2 className="eyebrow mb-4 text-sage">{t}</h2>
      <ul className="space-y-2.5 text-sm text-white/80">
        {items.map(([to, l]) => (
          <li key={to}>
            <Link className="transition hover:text-white hover:underline underline-offset-4" to={to}>{l}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <footer className="on-dark border-t border-white/10 bg-forest-deep text-white">
      <Container className="py-16">
        <div className="grid gap-12 md:grid-cols-[1.5fr_1fr_1fr_1fr_1fr]">
          <div>
            <Logo light />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/80">
              Community-powered travel across Karnataka. Stay in local homes, walk with resident guides, and support small regional businesses directly.
            </p>
            <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-sage">
              <Compass className="size-3.5" aria-hidden />
              Karnataka, India · VTU Community Project
            </p>
          </div>
          {col('Discover', [
            ['/explore', 'Explore Karnataka'],
            ['/homestays', 'Homestays'],
            ['/guides', 'Local guides'],
            ['/experiences', 'Experiences'],
            ['/businesses', 'Local businesses'],
          ])}
          {col('Plan Your Trip', [
            ['/hidden-gems', 'Hidden gems'],
            ['/planner', 'Trip planner'],
            ['/explore/coorg', 'Coorg'],
            ['/explore/hampi', 'Hampi'],
            ['/explore/gokarna', 'Gokarna'],
          ])}
          {col('Community', [
            ['/community', 'Community impact'],
            ['/about', 'About LocalLoop'],
            ...(!STATIC_DEMO ? [['/register?role=business_owner', 'Become a local partner'] as [string, string]] : []),
            ['/hidden-gems', 'Submit a hidden gem'],
          ])}
          {col('Support', [
            ['/contact', 'Contact us'],
            ['/terms', 'Terms and conditions'],
            ['/privacy', 'Privacy policy'],
            ...(!STATIC_DEMO ? [['/login', 'Member sign in'] as [string, string]] : []),
          ])}
        </div>
        <div className="mt-10 border-t border-white/15 pt-6">
          <h2 className="eyebrow mb-3 text-sage">Photo credits</h2>
          <ul className="grid gap-x-6 gap-y-2 text-xs text-white/70 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(PHOTO_ATTRIBUTIONS).map(([image, attribution]) => (
              <li key={image}>
                <a href={attribution.sourceUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-white">{attribution.creator}</a>
                {' · '}
                <a href={attribution.licenseUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-white">{attribution.license}</a>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/15 pt-8 text-xs text-white/60 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} LocalLoop Karnataka. Listings marked “Sample data” are demonstration records.</p>
          <p>Built with local hosts, guides &amp; artisans across Karnataka.</p>
        </div>
      </Container>
    </footer>
  );
}

export default function Layout() {
  const loc = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <Nav />
      {STATIC_DEMO && (
        <div className="border-b border-sand-deep/20 bg-cream">
          <Container className="py-2 text-sm text-ink">
            <strong>Static demo:</strong> sample listings and illustrative photos only. Accounts, bookings, uploads and submissions are disabled; nothing is saved.
          </Container>
        </div>
      )}
      <main id="main" tabIndex={-1}><Outlet /></main>
      <Footer />
    </>
  );
}
