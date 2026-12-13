import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Star, Loader2, BadgeCheck, FlaskConical } from 'lucide-react';

export function Button({ variant = 'primary', loading, className = '', children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'sand' | 'danger'; loading?: boolean }) {
  const v = { primary: 'bg-forest text-white hover:bg-forest-deep', ghost: 'border border-line bg-white text-ink hover:border-forest', sand: 'bg-sand text-forest-deep hover:brightness-95', danger: 'border border-danger/50 text-danger bg-white hover:bg-danger/5' }[variant];
  return (
    <button {...p} disabled={p.disabled || loading} className={`inline-flex items-center justify-center gap-2 rounded-sm px-4 py-2.5 text-sm font-semibold transition active:scale-[.98] disabled:opacity-60 disabled:cursor-not-allowed ${v} ${className}`}>
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}{children}
    </button>
  );
}
export const LinkButton = ({ to, variant = 'primary', children, className = '' }: { to: string; variant?: 'primary' | 'ghost' | 'sand'; children: ReactNode; className?: string }) => {
  const v = { primary: 'bg-forest text-white hover:bg-forest-deep', ghost: 'border border-line bg-white hover:border-forest', sand: 'bg-sand text-forest-deep hover:brightness-95' }[variant];
  return <Link to={to} className={`inline-flex items-center justify-center gap-2 rounded-sm px-4 py-2.5 text-sm font-semibold transition active:scale-[.98] ${v} ${className}`}>{children}</Link>;
};

export function Field({ label, error, hint, children, id }: { label: string; error?: string; hint?: string; children: ReactNode; id: string }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
      {children}
      {hint && !error && <p id={id + '-h'} className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p id={id + '-e'} role="alert" className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}
export const inputCls = 'w-full rounded-sm border border-line bg-white px-3 py-2.5 text-sm focus:border-forest';

export const Stars = ({ value, count }: { value: number | string | null; count?: number }) =>
  value == null ? <span className="text-xs text-muted">No reviews yet</span> : (
    <span className="inline-flex items-center gap-1 text-sm" aria-label={`Rated ${value} out of 5${count != null ? ` from ${count} reviews` : ''}`}>
      <Star className="size-4 fill-sand text-sand" aria-hidden /><strong>{value}</strong>{count != null && <span className="text-muted">({count})</span>}
    </span>
  );

export const DemoTag = () => (
  <span className="inline-flex items-center gap-1 rounded-sm bg-sand/25 px-1.5 py-0.5 text-xs font-semibold text-sand-deep"><FlaskConical className="size-3" aria-hidden />Sample data</span>
);
export const Verified = ({ v }: { v: string }) => v === 'verified'
  ? <span className="inline-flex items-center gap-1 text-xs font-semibold text-forest"><BadgeCheck className="size-4" aria-hidden />Verified</span>
  : <span className="text-xs text-muted">Not yet verified</span>;

const STATUS: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-900 border-amber-200', accepted: 'bg-emerald-50 text-emerald-900 border-emerald-200', confirmed: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  completed: 'bg-slate-100 text-slate-800 border-slate-200', rejected: 'bg-red-50 text-red-900 border-red-200', cancelled: 'bg-red-50 text-red-900 border-red-200',
  approved: 'bg-emerald-50 text-emerald-900 border-emerald-200', published: 'bg-emerald-50 text-emerald-900 border-emerald-200', verified: 'bg-emerald-50 text-emerald-900 border-emerald-200',
};
export const StatusPill = ({ s }: { s: string }) => <span className={`inline-block rounded-sm border px-2 py-0.5 text-xs font-semibold capitalize ${STATUS[s] ?? 'bg-white border-line'}`}>{s}</span>;

export const Skeleton = ({ className = 'h-24' }: { className?: string }) => <div className={`skeleton ${className}`} aria-hidden />;
export const ListSkeleton = ({ n = 3 }: { n?: number }) => <div className="grid gap-4" role="status" aria-label="Loading">{Array.from({ length: n }, (_, i) => <Skeleton key={i} className="h-28" />)}</div>;
export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="rounded-sm border border-dashed border-line bg-white p-8 text-center"><p className="font-semibold">{title}</p>{children && <div className="mt-2 text-sm text-muted">{children}</div>}</div>
);
export const ErrorBox = ({ message, retry }: { message: string; retry?: () => void }) => (
  <div role="alert" className="rounded-sm border border-danger/30 bg-red-50 p-4 text-sm text-danger">{message} {retry && <button onClick={retry} className="underline font-semibold">Try again</button>}</div>
);

/** Fetch helper with loading/error state. */
export function useFetch<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const fnRef = useRef(fn); fnRef.current = fn;
  useEffect(() => {
    let live = true; setLoading(true); setError('');
    fnRef.current().then(d => live && setData(d)).catch(e => live && setError(e.message)).finally(() => live && setLoading(false));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { data, error, loading, reload: () => setTick(t => t + 1) };
}

/** Modal dialog with focus trap, Escape to close, and focus restore. */
export function Dialog({ open, onClose, title, children, className = 'max-w-md' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current!;
    const focusables = () => el.querySelectorAll<HTMLElement>('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])');
    focusables()[0]?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab') { const f = focusables(); if (!f.length) return; const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); prev?.focus(); };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[900] grid place-items-center bg-ink/50 p-4" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={`w-full rounded-sm bg-white p-6 shadow-xl ${className}`}>
        <h2 className="mb-4 text-2xl">{title}</h2>{children}
      </div>
    </div>
  );
}

export const PageHead = ({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div><h1 className="text-3xl sm:text-4xl">{title}</h1>{sub && <p className="mt-1 max-w-prose text-muted">{sub}</p>}</div>{action}
  </div>
);
export const Container = ({ children, className = '' }: { children: ReactNode; className?: string }) => <div className={`mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 ${className}`}>{children}</div>;

export function useTitle(t: string) { useEffect(() => { document.title = `${t} | LocalLoop`; }, [t]); }
