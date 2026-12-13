import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';

interface T { id: number; kind: 'ok' | 'err'; text: string }
const Ctx = createContext<(text: string, kind?: 'ok' | 'err') => void>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<T[]>([]);
  const push = useCallback((text: string, kind: 'ok' | 'err' = 'ok') => {
    const id = Date.now() + Math.random();
    setItems(a => [...a, { id, kind, text }]);
    setTimeout(() => setItems(a => a.filter(x => x.id !== id)), 5000);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="fixed bottom-4 right-4 left-4 sm:left-auto z-[1000] flex flex-col gap-2 sm:w-96" role="status" aria-live="polite">
        {items.map(t => (
          <div key={t.id} className={`flex items-start gap-3 rounded-sm border px-4 py-3 text-sm shadow-lg bg-white ${t.kind === 'ok' ? 'border-forest/30' : 'border-danger/40'}`}>
            {t.kind === 'ok' ? <CheckCircle2 className="size-5 text-forest shrink-0" aria-hidden /> : <AlertCircle className="size-5 text-danger shrink-0" aria-hidden />}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
