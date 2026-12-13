import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api, addDays, money, todayISO, ApiError, STATIC_DEMO } from '../api';
import { useAuth } from '../auth';
import { useToast } from '../toast';
import { Button, Field, inputCls } from './ui';

type Kind = 'homestay' | 'guide' | 'experience';
export default function BookingPanel({ kind, id, price, unit, maxGuests, held, availableDays, runsOn }: {
  kind: Kind; id: string; price: number; unit: string; maxGuests: number; held?: { start_date: string; end_date: string }[]; availableDays?: string[]; runsOn?: number[];
}) {
  const { user } = useAuth(); const nav = useNavigate(); const loc = useLocation(); const toast = useToast();
  const [start, setStart] = useState(''); const [end, setEnd] = useState(''); const [guests, setGuests] = useState(2); const [note, setNote] = useState('');
  const [errs, setErrs] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false);
  const single = kind === 'experience';
  const nights = start && end ? Math.round((Date.parse(end) - Date.parse(start)) / 86400000) : 0;
  const units = kind === 'homestay' ? nights : kind === 'guide' ? (start && end ? nights + 1 : 0) : guests;
  const total = Math.max(0, units) * price * (kind === 'experience' ? 1 : 1);
  if (STATIC_DEMO) {
    return (
      <div className="rounded-sm border border-line bg-white p-5 shadow-sm lg:sticky lg:top-24">
        <p className="font-semibold text-ink">Booking requests are disabled</p>
        <p className="mt-2 text-sm leading-relaxed text-muted">This is a read-only demo. Listing details and prices are sample data, and availability is not checked.</p>
      </div>
    );
  }

  const validate = () => {
    const e: Record<string, string> = {};
    if (!start) e.start = single ? 'Choose a date' : 'Choose a start date';
    else if (start < todayISO()) e.start = 'Date cannot be in the past';
    if (!single) { if (!end) e.end = 'Choose an end date'; else if (start && (kind === 'homestay' ? end <= start : end < start)) e.end = kind === 'homestay' ? 'Check-out must be after check-in' : 'End date cannot be before start'; }
    if (guests < 1 || guests > maxGuests) e.guests = `Between 1 and ${maxGuests} guests`;
    if (kind === 'homestay' && start && end && held?.some(h => start < h.end_date && end > h.start_date)) e.end = 'Those dates are already held';
    if (kind === 'guide' && start && end && availableDays) { for (let d = start; d <= end; d = addDays(d, 1)) if (!availableDays.includes(d)) { e.end = 'Guide is unavailable on some selected days'; break; } }
    if (kind === 'experience' && start && runsOn && !runsOn.includes(new Date(start + 'T00:00:00').getDay())) e.start = 'This experience does not run on that day';
    setErrs(e); return !Object.keys(e).length;
  };
  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!user) return nav('/login', { state: { from: loc.pathname } });
    if (!validate()) return;
    setBusy(true);
    try {
      const body: any = { type: kind, start_date: start, guests, note: note || undefined };
      if (kind === 'homestay') { body.homestay_id = id; body.end_date = end; }
      if (kind === 'guide') { body.guide_id = id; body.end_date = end; }
      if (kind === 'experience') body.experience_id = id;
      const b = await api('/bookings', { body });
      toast('Request sent. The host will respond soon.'); nav(`/dashboard/bookings/${b.id}`);
    } catch (e) { const m = e instanceof ApiError ? e.message : 'Could not send request.'; setErrs({ form: m }); toast(m, 'err'); } finally { setBusy(false); }
  };
  const min = todayISO();
  return (
    <form onSubmit={submit} noValidate className="rounded-sm border border-line bg-white p-5 shadow-sm lg:sticky lg:top-24" aria-label="Booking request">
      <p className="mb-4"><span className="font-serif text-3xl">{money(price)}</span> <span className="text-sm text-muted">{unit}</span></p>
      <div className="grid gap-3">
        <div className={single ? '' : 'grid grid-cols-2 gap-3'}>
          <Field id="b-start" label={kind === 'homestay' ? 'Check-in' : single ? 'Date' : 'From'} error={errs.start}><input id="b-start" type="date" min={min} value={start} onChange={e => setStart(e.target.value)} className={inputCls} aria-invalid={!!errs.start} /></Field>
          {!single && <Field id="b-end" label={kind === 'homestay' ? 'Check-out' : 'To'} error={errs.end}><input id="b-end" type="date" min={start || min} value={end} onChange={e => setEnd(e.target.value)} className={inputCls} aria-invalid={!!errs.end} /></Field>}
        </div>
        <Field id="b-guests" label="Guests" error={errs.guests}><input id="b-guests" type="number" min={1} max={maxGuests} value={guests} onChange={e => setGuests(Number(e.target.value))} className={inputCls} /></Field>
        <Field id="b-note" label="Message to host (optional)"><textarea id="b-note" rows={2} maxLength={500} value={note} onChange={e => setNote(e.target.value)} className={inputCls} /></Field>
      </div>
      {errs.form && <p role="alert" className="mt-3 text-sm text-danger">{errs.form}</p>}
      {total > 0 && <p className="mt-4 flex justify-between border-t border-line pt-3 text-sm"><span>Estimated total</span><strong>{money(total)}</strong></p>}
      <Button type="submit" className="mt-4 w-full" loading={busy}>{user ? 'Request to book' : 'Log in to request'}</Button>
      <p className="mt-3 text-xs text-muted">No payment is taken. The host reviews your request and you pay them directly if accepted. {!user && <Link to="/register" className="underline">Create an account</Link>}</p>
    </form>
  );
}
