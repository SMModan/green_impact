import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

const COLORS = { green: '#0f8a5f', gold: '#c9a13b' };

export default function SaudiMap({ points, height = 420 }) {
  const ref = useRef(null);

  useEffect(() => {
    let map = null;
    let cancelled = false;
    (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !ref.current) return;
      map = L.map(ref.current, { scrollWheelZoom: false, attributionControl: true }).setView([23.9, 44.5], 5);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      }).addTo(map);
      points.forEach((p) => {
        const color = COLORS[p.tone || 'green'];
        const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
        L.circleMarker([p.lat, p.lng], {
          radius: Math.min(6 + Math.log10(Math.max(p.weight, 10)) * 2.2, 22),
          color,
          fillColor: color,
          fillOpacity: 0.35,
          weight: 2
        }).addTo(map).bindPopup(`<div dir="auto"><b>${esc(p.title)}</b><br/>${p.lines.map(esc).join('<br/>')}</div>`);
      });
    })();
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [points]);

  return <div ref={ref} dir="ltr" className="saudi-map" style={{ height }} />;
}
