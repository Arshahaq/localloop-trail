import { useState } from 'react';
import { photoFor } from '../photos';

function hash(s: string) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
const TONES: Record<string, [string, string]> = {
  heritage: ['#6b5a3c', '#d9c9a0'], nature: ['#173F32', '#A5B7A5'], coast: ['#2f5b63', '#a9cdd0'], wildlife: ['#3b4a2a', '#b5c28a'],
  culture: ['#6a3d2a', '#e0bb96'], adventure: ['#2c4a52', '#a8c3c7'], spiritual: ['#5a4a6a', '#cbbfd6'], default: ['#173F32', '#A5B7A5'],
};

export function Contours({ seed, tone = 'default', className = '' }: { seed: string; tone?: string; className?: string }) {
  const h = hash(seed); const [bg, fg] = TONES[tone] ?? TONES.default;
  const cx = 20 + (h % 60), cy = 20 + ((h >> 8) % 60);
  const rings = Array.from({ length: 11 }, (_, i) => {
    const r = 6 + i * 7, w = 1 + ((h >> (i + 3)) % 5) * 0.12;
    return <ellipse key={i} cx={cx + Math.sin(i + h) * 3} cy={cy + Math.cos(i * 1.3 + h) * 3} rx={r * (1.1 + w * 0.2)} ry={r * (0.8 + w * 0.15)} transform={`rotate(${(h % 50) + i * 3} ${cx} ${cy})`} fill="none" stroke={fg} strokeOpacity={0.55 - i * 0.03} strokeWidth="0.5" />;
  });
  return <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true"><rect width="100" height="100" fill={bg} />{rings}</svg>;
}

export function Img({
  slug,
  fallbackSlug,
  src,
  alt,
  tone,
  className = '',
  imgClassName = '',
  ratio = 'aspect-[4/3]',
  eager,
}: {
  slug: string;
  fallbackSlug?: string;
  src?: string | null;
  alt: string;
  tone?: string;
  className?: string;
  imgClassName?: string;
  ratio?: string;
  eager?: boolean;
}) {
  const [loadedUrl, setLoadedUrl] = useState('');
  const [failedUrl, setFailedUrl] = useState('');
  const url = src || photoFor(slug, fallbackSlug);
  const loaded = Boolean(url) && loadedUrl === url;
  const failed = Boolean(url) && failedUrl === url;
  return (
    <div className={`relative overflow-hidden bg-cream ${ratio} ${className}`}>
      {url && !failed
        ? <>
            {!loaded && <div className="skeleton absolute inset-0" aria-hidden="true" />}
            <img src={url} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onLoad={() => setLoadedUrl(url)} onError={() => setFailedUrl(url)} className={`absolute inset-0 size-full object-cover opacity-0 transition-[opacity,transform] duration-700 ease-out group-hover:scale-[1.04] ${loaded ? 'opacity-100' : ''} ${imgClassName}`} />
          </>
        : <Contours seed={slug} tone={tone} className="absolute inset-0 size-full" />}
    </div>
  );
}
