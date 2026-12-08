// Choosing a location (D-30): click the map, or use the browser's location.
// The browser asks the member for permission first; nothing is sent anywhere else.
//
//   <LocationPicker value={{ lat, lng } | null} onChange={setPoint} radiusKm={10} />
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import MapView from './MapView.jsx';
import Button from '../ui/Button.jsx';

export default function LocationPicker({ value, onChange, radiusKm, error, className }) {
  const { t } = useTranslation();
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState(null);

  function useMyLocation() {
    if (!navigator.geolocation) {
      setGeoError(t('map.noGeolocation'));
      return;
    }
    setLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        onChange({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        setLocating(false);
        setGeoError(t('map.geolocationDenied'));
      },
      { timeout: 10000 }
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" icon="pin" onClick={useMyLocation} disabled={locating}>
          {locating ? t('map.locating') : t('map.useMyLocation')}
        </Button>
        <span className="text-sm text-stone">{value ? t('map.chosen') : t('map.clickToChoose')}</span>
      </div>
      <MapView point={value} circleKm={radiusKm} onPick={onChange} label={t('map.pickLabel')} className={className} />
      {(error || geoError) && <p className="text-sm text-danger">{error || geoError}</p>}
    </div>
  );
}
