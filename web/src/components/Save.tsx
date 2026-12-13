import { useEffect, useSyncExternalStore } from 'react';
import { Heart } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, STATIC_DEMO } from '../api';
import { useAuth } from '../auth';
import { useToast } from '../toast';

// Tiny shared store so every Save button reflects the same wishlist.
let saved = new Set<string>(); let loaded = false; const subs = new Set<() => void>();
const emit = () => { saved = new Set(saved); subs.forEach(f => f()); };
const key = (t: string, id: string) => `${t}:${id}`;
export async function loadWishlist() { try { const r = await api<{ items: { item_type: string; item_id: string }[] }>('/wishlist'); saved = new Set(r.items.map(i => key(i.item_type, i.item_id))); loaded = true; emit(); } catch { /* anonymous */ } }
export const resetWishlist = () => { saved = new Set(); loaded = false; emit(); };

export function SaveButton({ type, id, name }: { type: 'destination' | 'homestay' | 'experience' | 'guide'; id: string; name: string }) {
  const { user } = useAuth(); const nav = useNavigate(); const loc = useLocation(); const toast = useToast();
  const s = useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => saved);
  useEffect(() => { if (user && !loaded) loadWishlist(); if (!user && loaded) resetWishlist(); }, [user]);
  if (STATIC_DEMO) return null;
  const on = s.has(key(type, id));
  const click = async (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (!user) { toast('Log in to save places to your wishlist.'); return nav('/login', { state: { from: loc.pathname } }); }
    try {
      await api('/wishlist', { method: on ? 'DELETE' : 'POST', body: { item_type: type, item_id: id } });
      on ? saved.delete(key(type, id)) : saved.add(key(type, id)); emit();
      toast(on ? `Removed ${name} from your wishlist.` : `Saved ${name}.`);
    } catch (err: any) { toast(err.message, 'err'); }
  };
  return (
    <button onClick={click} aria-pressed={on} aria-label={`${on ? 'Remove' : 'Save'} ${name} ${on ? 'from' : 'to'} wishlist`} className="grid size-9 place-items-center rounded-full bg-white/95 text-forest shadow transition hover:scale-105 active:scale-95">
      <Heart className={`size-4 ${on ? 'fill-danger text-danger' : ''}`} aria-hidden />
    </button>
  );
}
