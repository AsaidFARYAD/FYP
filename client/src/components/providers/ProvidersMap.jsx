// Home page map (D-80): verified providers on the map, so visitors can see at a glance
// who works around them (FR-2.5 map view, SI-3 Leaflet + OpenStreetMap).
//   - At first: the best-rated verified providers (the same search as the list below).
//   - After "Use my location" or a tap on the map: the verified providers whose own radius reaches that
//     point (BR-8), with the search radius drawn as a circle.
// A dot opens the provider's profile. Phone numbers are never on the map (SEC-6).
// The map library loads separately (lazy), so the top of the home page stays fast (PER-3).
import { lazy, Suspense, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import Button from '../ui/Button.jsx';
import { searchProviders } from '../../api/search.js';
import { useLoad } from '../../hooks/useLoad.js';

const MapView = lazy(() => import('../map/MapView.jsx'));
const MAP_HEIGHT = 'h-[360px] sm:h-[440px]';

export default function ProvidersMap() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [point, setPoint] = useState(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState(null);

  const result = useLoad(
    () => searchProviders(point ? { verified: true, lat: point.lat, lng: point.lng } : { verified: true, sort: 'best' }),
    [point?.lat, point?.lng]
  );
  const data = result.status === 'ready' ? result.data : null;
  const markers = useMemo(
    () => (data?.providers ?? []).filter((p) => p.serviceLocation).map((p) => ({ id: p.id, label: p.name, ...p.serviceLocation })),
    [data]
  );

  function useMyLocation() {
    if (!navigator.geolocation) return setGeoError(t('map.noGeolocation'));
    setLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => { setLocating(false); setPoint({ lat: pos.coords.latitude, lng: pos.coords.longitude }); },
      () => { setLocating(false); setGeoError(t('map.geolocationDenied')); },
      { timeout: 10000 }
    );
  }

  // The full search page opens on its map view, at the same point when one was chosen.
  const searchLink = point ? `/search?view=map&lat=${point.lat.toFixed(5)}&lng=${point.lng.toFixed(5)}` : '/search?view=map';

  let status = '';
  if (result.status === 'loading') status = t('search.page.searching');
  else if (result.status === 'error') status = t('auth.errors.network');
  else if (data && markers.length === 0) status = t(point ? 'providers.mapEmptyNear' : 'providers.mapEmpty');
  else if (data) status = t(point ? 'providers.mapCountNear' : 'providers.mapCount', { count: markers.length });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" icon="pin" onClick={useMyLocation} disabled={locating}>
          {locating ? t('map.locating') : t('map.useMyLocation')}
        </Button>
        {point && <Button variant="ghost" onClick={() => setPoint(null)}>{t('providers.mapShowAll')}</Button>}
        <Button to={searchLink} variant="ghost" icon="arrow">{t('providers.mapOpenSearch')}</Button>
      </div>
      <p className="text-sm text-stone" aria-live="polite">{status}</p>
      {geoError && <p className="text-sm text-danger">{geoError}</p>}
      <Suspense fallback={<div className={`w-full rounded-lg border border-line bg-sunken ${MAP_HEIGHT}`} />}>
        <MapView
          markers={markers}
          point={point}
          circleKm={point ? data?.radiusKm : undefined}
          onMarkerClick={(id) => navigate(`/providers/${id}`)}
          onPick={(p) => { setGeoError(null); setPoint(p); }}
          label={t('search.page.mapLabel')}
          className={MAP_HEIGHT}
        />
      </Suspense>
    </div>
  );
}
