import { NavLink, Outlet } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { Container } from './ui';

export interface DashLink { to: string; label: string; icon: LucideIcon; end?: boolean }
export function DashShell({ title, links }: { title: string; links: DashLink[] }) {
  return (
    <Container className="grid gap-8 py-10 lg:grid-cols-[240px_1fr]">
      <nav aria-label={title} className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-sm border border-line bg-white p-2 lg:p-3">
          <p className="eyebrow mb-2.5 hidden px-3 pt-1 text-sand-deep lg:block">{title}</p>
          <ul className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
            {links.map(l => (
              <li key={l.to} className="shrink-0">
                <NavLink
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-sm px-3 py-2 text-sm font-semibold whitespace-nowrap transition ${
                      isActive ? 'bg-forest text-white' : 'text-ink/80 hover:bg-paper hover:text-forest'
                    }`
                  }
                >
                  <l.icon className="size-4 shrink-0" aria-hidden />
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      </nav>
      <div className="min-w-0"><Outlet /></div>
    </Container>
  );
}

export const Table = ({ head, children }: { head: string[]; children: React.ReactNode }) => (
  <div className="overflow-x-auto rounded-sm border border-line bg-white shadow-xs">
    <table className="w-full text-left text-sm">
      <thead className="border-b border-line bg-cream/60">
        <tr>{head.map(h => <th key={h} scope="col" className="eyebrow px-4 py-3.5 text-[11px] text-muted">{h}</th>)}</tr>
      </thead>
      <tbody className="divide-y divide-line">{children}</tbody>
    </table>
  </div>
);

export const Stat = ({ label, value, note }: { label: string; value: React.ReactNode; note?: string }) => (
  <div className="editorial-card p-5">
    <p className="font-serif text-4xl font-medium text-forest">{value}</p>
    <p className="mt-1 text-sm font-medium text-muted">{label}</p>
    {note && <p className="mt-1.5 text-xs text-muted-soft">{note}</p>}
  </div>
);
