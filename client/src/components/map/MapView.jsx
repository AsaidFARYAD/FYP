// A map of points (SDD SI-3: Leaflet with OpenStreetMap tiles; decisions D-28, D-30).
//
//   <MapView markers={[{ id, lat, lng, label }]} onMarkerClick={(id) => ...} />
//   <MapView point={{ lat, lng }} circleKm={10} onPick={({ lat, lng }) => ...} />
//
// markers: provider points.  point: the chosen location (with an optional radius circle).
// onPick: called when the map is clicked, to choose a location.
//
// Leaflet is not a React library, so the map is created once in an effect and the
// markers are redrawn whenever the props change.
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Only used to centre the map when nothing is chosen yet: the first version targets Vehari.
export const VEHARI = { lat: 30.045, lng: 72.35 };

const COLORS = { forest: '#0f5a3c', saffron: '#e3a23a' };

export default function MapView({ markers = [], point, circleKm, onPick, onMarkerClick, label, className = 'h-80' }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  // Keep the latest callbacks without re-creating the map.
  const callbacks = useRef({});
  callbacks.current = { onPick, onMarkerClick };

  // 1. Create the map once.
  useEffect(() => {
    const map = L.map(containerRef.current, { center: [VEHARI.lat, VEHARI.lng], zoom: 13 });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    map.on('click', (e) => callbacks.current.onPick?.({ lat: e.latlng.lat, lng: e.latlng.lng }));
    mapRef.current = map;
    return () => map.remove();
  }, []);

  // 2. Redraw the chosen point, its circle and the provider markers.
  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    layer.clearLayers();
    const bounds = [];

    for (const m of markers) {
      const marker = L.circleMarker([m.lat, m.lng], {
        radius: 9, color: '#ffffff', weight: 2, fillColor: COLORS.forest, fillOpacity: 1,
        bubblingMouseEvents: false, // clicking a provider must not also choose a location
      }).addTo(layer);
      // Names come from users, so they are added as text, never as HTML.
      const text = document.createElement('span');
      text.textContent = m.label;
      marker.bindTooltip(text);
      marker.on('click', () => callbacks.current.onMarkerClick?.(m.id));
      bounds.push([m.lat, m.lng]);
    }

    if (point) {
      if (circleKm) {
        L.circle([point.lat, point.lng], {
          radius: circleKm * 1000, color: COLORS.forest, weight: 1.5, fillColor: COLORS.forest, fillOpacity: 0.08,
        }).addTo(layer);
      }
      L.circleMarker([point.lat, point.lng], {
        radius: 11, color: '#ffffff', weight: 3, fillColor: COLORS.saffron, fillOpacity: 1,
      }).addTo(layer);
      bounds.push([point.lat, point.lng]);
    }

    // Show everything: one point is centred, several are fitted into view.
    if (bounds.length === 1 && !circleKm) map.setView(bounds[0], Math.max(map.getZoom(), 13));
    else if (point && circleKm) map.fitBounds(L.latLng(point.lat, point.lng).toBounds(circleKm * 2000));
    else if (bounds.length > 1) map.fitBounds(bounds, { padding: [30, 30], maxZoom: 15 });
  }, [markers, point, circleKm]);

  // dir="ltr": maps are not mirrored in the Urdu layout.
  return <div ref={containerRef} dir="ltr" role="region" aria-label={label} className={`z-0 w-full overflow-hidden rounded-lg border border-line ${className}`} />;
}
