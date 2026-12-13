import { useCallback, useState } from 'react';
import { ChevronLeft, ChevronRight, Images } from 'lucide-react';
import { Img } from './Img';
import { Container, Dialog } from './ui';
import { PHOTO_ATTRIBUTIONS } from '../photos';

type DestinationImage = { url: string; alt: string; credit?: string | null };

export function DestinationGallery({ name, images }: { name: string; images: DestinationImage[] }) {
  const gallery = images.slice(0, 5);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const closeGallery = useCallback(() => setSelectedIndex(null), []);
  const selected = selectedIndex === null ? null : gallery[selectedIndex];
  const attribution = selected ? PHOTO_ATTRIBUTIONS[selected.url] : undefined;

  if (gallery.length < 2) return null;

  const move = (offset: number) => {
    setSelectedIndex(index => index === null ? null : (index + offset + gallery.length) % gallery.length);
  };

  return (
    <>
      <section className="bg-paper py-8 sm:py-10" aria-labelledby="destination-photos">
        <Container>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow mb-1 text-sand-deep">A closer look</p>
              <h2 id="destination-photos" className="text-2xl sm:text-3xl">Scenes from {name}</h2>
            </div>
            <button type="button" onClick={() => setSelectedIndex(0)} className="inline-flex items-center gap-2 rounded-sm border border-line bg-white px-3 py-2 text-sm font-semibold text-forest transition hover:border-forest focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
              <Images className="size-4" aria-hidden /> View all {gallery.length} photos
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-12 md:auto-rows-[150px]">
            {gallery.map((image, index) => (
              <button
                type="button"
                key={image.url}
                onClick={() => setSelectedIndex(index)}
                aria-label={`View photo: ${image.alt}`}
                className={`group relative overflow-hidden rounded-sm bg-cream text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${index === 0 ? 'col-span-2 aspect-[16/9] md:col-span-7 md:row-span-2 md:aspect-auto' : 'aspect-[4/3] md:col-span-5 md:aspect-auto'}`}
              >
                <Img slug={`${name}-${index}`} src={image.url} alt={image.alt} ratio="h-full" />
                <span className="absolute inset-0 bg-gradient-to-t from-ink/35 to-transparent opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                <span className="sr-only">Open photo {index + 1} of {gallery.length}</span>
              </button>
            ))}
          </div>
        </Container>
      </section>
      <Dialog open={selected !== null} onClose={closeGallery} title={`${name} photo gallery`} className="max-w-5xl">
        {selected && selectedIndex !== null && (
          <>
            <div className="relative overflow-hidden rounded-sm bg-ink">
              <Img slug={`${name}-${selectedIndex}`} src={selected.url} alt={selected.alt} ratio="aspect-[16/10] max-h-[70vh]" className="w-full" />
              {gallery.length > 1 && (
                <>
                  <button type="button" onClick={() => move(-1)} aria-label="Previous photo" className="absolute left-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-ink shadow transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
                    <ChevronLeft className="size-5" aria-hidden />
                  </button>
                  <button type="button" onClick={() => move(1)} aria-label="Next photo" className="absolute right-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-ink shadow transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
                    <ChevronRight className="size-5" aria-hidden />
                  </button>
                </>
              )}
            </div>
            <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-ink">{selected.alt}</p>
                {attribution
                  ? <p className="mt-1 text-xs text-muted">
                      Photo: {attribution.creator} · <a href={attribution.sourceUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-forest">Image source</a> · <a href={attribution.licenseUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-forest">{attribution.license}</a>
                    </p>
                  : selected.credit && <p className="mt-1 text-xs text-muted">Photo credit: {selected.credit}</p>}
              </div>
              <p aria-live="polite" className="text-sm font-medium text-muted">{selectedIndex + 1} / {gallery.length}</p>
            </div>
          </>
        )}
      </Dialog>
    </>
  );
}
