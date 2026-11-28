import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Icon, CAT_COLOR, P } from './components.jsx';
import { tx } from './i18n.js';

/**
 * City map. Pins sit at the centre of a neighbourhood (approximate), never at an exact meeting point.
 * items: [{ key, lat, lng, title, sub, href, category, kind: 'activity' | 'event' | 'tip' }]
 */
export const googleMapsUrl = (query) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

export default function MapView({ items, center, height = 460, bare = false }) {
  const el = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);

  useEffect(() => {
    const m = L.map(el.current, { zoomControl: true, attributionControl: true, scrollWheelZoom: false }).setView(center, 13);
    // OpenStreetMap's own tiles: free with attribution, no key. (CARTO's free tiles now need an API key.)
    // The page sends no referrer by default; OpenStreetMap's tile policy asks for one, so send the site's origin.
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, referrerPolicy: 'strict-origin-when-cross-origin',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m);
    m.on('focus', () => m.scrollWheelZoom.enable());
    m.on('blur', () => m.scrollWheelZoom.disable());
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => { m.remove(); map.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const m = map.current; const g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    // Spread pins that share a neighbourhood centre in a small circle so each stays tappable.
    const seen = {};
    const pts = [];
    for (const it of items) {
      const k = `${it.lat.toFixed(4)},${it.lng.toFixed(4)}`;
      const n = (seen[k] = (seen[k] || 0) + 1) - 1;
      const ang = n * 2.4; const r = n ? 0.0011 + 0.00025 * n : 0;
      const lat = it.lat + r * Math.cos(ang); const lng = it.lng + r * Math.sin(ang) * 1.15;
      pts.push([lat, lng]);
      const color = it.kind === 'tip' ? '#b7791f' : CAT_COLOR[it.category] || CAT_COLOR.other;
      const path = P[it.kind === 'tip' ? 'star' : it.category] || P.other;
      const html = `<span class="map-pin ${it.kind}" style="--pin:${color}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg></span>`;
      const marker = L.marker([lat, lng], { icon: L.divIcon({ html, className: 'map-pin-wrap', iconSize: [34, 34], iconAnchor: [17, 34], popupAnchor: [0, -30] }), title: it.title, keyboard: true });
      const pop = document.createElement('div');
      pop.className = 'map-pop';
      const a = document.createElement(it.href ? 'a' : 'div');
      if (it.href) a.href = it.href;
      const strong = document.createElement('strong'); strong.textContent = it.title; a.appendChild(strong);
      if (it.sub) { const s = document.createElement('span'); s.textContent = it.sub; a.appendChild(s); }
      pop.appendChild(a);
      const g2 = document.createElement('a');
      g2.className = 'map-pop-google';
      g2.href = googleMapsUrl(`${it.lat},${it.lng}`);
      g2.target = '_blank'; g2.rel = 'noopener noreferrer';
      g2.textContent = tx('Open area in Google Maps');
      pop.appendChild(g2);
      marker.bindPopup(pop);
      g.addLayer(marker);
    }
    if (pts.length > 1) m.fitBounds(pts, { padding: [36, 36], maxZoom: 14 });
    else if (pts.length === 1) m.setView(pts[0], 14);
  }, [items]);

  // Leaflet measures its box once; tell it when the box changes size (full screen, phone turned).
  useEffect(() => {
    const m = map.current;
    if (!m) return undefined;
    const fix = () => m.invalidateSize();
    const id = setTimeout(fix, 60);
    window.addEventListener('resize', fix);
    return () => { clearTimeout(id); window.removeEventListener('resize', fix); };
  }, [height]);

  return (
    <div className={`map-box ${bare ? 'map-bare' : ''}`} style={bare ? { height } : undefined}>
      <div ref={el} style={{ height: bare ? '100%' : height }} role="region" aria-label={tx('Map of the city')} />
      {!bare && <p className="tiny muted" style={{ padding: '8px 12px' }}><Icon name="pin" size={13} /> {tx('Pins show the neighbourhood, not the exact meeting point. Confirmed participants see the exact spot.')}</p>}
    </div>
  );
}
