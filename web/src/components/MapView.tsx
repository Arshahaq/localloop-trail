import { useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import { Link } from 'react-router-dom';

export interface Pin { id: string; title: string; lat: number; lng: number; kind: 'destination' | 'homestay' | 'experience'; href?: string; detail?: string }
const COLORS = { destination: '#244a38', homestay: '#d9a96b', experience: '#2f5b63' } as const;

function Fit({ pins }: { pins: Pin[] }) {
  const map = useMap();
  useEffect(() => {
    if (!pins.length) return;
    map.fitBounds(pins.map(p => [p.lat, p.lng] as [number, number]), { padding: [40, 40], maxZoom: 11 });
    setTimeout(() => map.invalidateSize(), 50);
  }, [pins, map]);
  return null;
}

export default function MapView({ pins, height = 'h-[420px]' }: { pins: Pin[]; height?: string }) {
  return (
    <div className={`${height} w-full overflow-hidden rounded-sm border border-line`} data-testid="map">
      <MapContainer center={[14.8, 75.7]} zoom={7} scrollWheelZoom={false} className="size-full" aria-label="Map of listings">
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Fit pins={pins} />
        {pins.map(p => (
          <CircleMarker key={p.kind + p.id} center={[p.lat, p.lng]} radius={p.kind === 'destination' ? 9 : 6} pathOptions={{ color: '#fff', weight: 2, fillColor: COLORS[p.kind], fillOpacity: 1 }}>
            <Popup><strong>{p.title}</strong><br /><span className="text-xs capitalize">{p.kind}{p.detail ? ` · ${p.detail}` : ''}</span>{p.href && <><br /><Link to={p.href}>View details</Link></>}</Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
