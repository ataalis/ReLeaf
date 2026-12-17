import React, { useEffect, useRef, useState } from 'react';
import { CircleMarker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { toast } from 'react-hot-toast';
import { FiCrosshair, FiSearch, FiX } from 'react-icons/fi';
import { useTranslation } from 'react-i18next';

// OpenStreetMap'in ücretsiz adres arama servisi (saniyede en fazla 1 istek)
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';

// Harita yatayda sonsuz akar; bir boylamı haritanın şu an baktığı dünya kopyasına taşımak için
// eklenecek 360'ın katını verir (ör. merkez 400 iken 30 → +360).
export const worldShiftTo = (map, lng) => Math.round((map.getCenter().lng - lng) / 360) * 360;

// Kontrolün içindeki tıklama/kaydırmalar haritaya geçmesin (yoksa konum seçilir)
const useIsolatedControl = () => {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) {
      L.DomEvent.disableClickPropagation(ref.current);
      L.DomEvent.disableScrollPropagation(ref.current);
    }
  }, []);
  return ref;
};

// Adres arama kutusu: seçilen sonuca gider ve onPick ile konumu bildirir
export const AddressSearch = ({ onPick }) => {
  const { t, i18n } = useTranslation();
  const map = useMap();
  const ref = useIsolatedControl();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    const q = query.trim();
    if (q.length < 3) return;
    try {
      setSearching(true);
      const params = new URLSearchParams({ format: 'json', q, limit: '5', 'accept-language': i18n.resolvedLanguage || 'en' });
      const res = await fetch(`${NOMINATIM_URL}?${params}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setResults(data);
      if (data.length === 0) toast(t('map.addressNotFound'), { icon: <FiSearch size={18} aria-hidden="true" /> });
    } catch {
      toast.error(t('map.searchUnavailable'));
    } finally {
      setSearching(false);
    }
  };

  const pick = (item) => {
    const lat = parseFloat(item.lat);
    // Sonucu haritanın şu an bulunduğu dünya kopyasına taşı; harita dünyalar boyunca geri savrulmasın
    const shift = worldShiftTo(map, parseFloat(item.lon));
    const lng = parseFloat(item.lon) + shift;
    const [south, north, west, east] = item.boundingbox.map(Number).map((v, i) => (i >= 2 ? v + shift : v));
    setResults([]);
    setQuery(item.display_name.split(',')[0]);
    // Kart, harita yerine oturduktan sonra açılsın ki arama kutusunun altında kalmasın
    map.once('moveend', () => onPick?.({ latitude: lat, longitude: lng, label: item.display_name }));
    map.flyToBounds([[south, west], [north, east]], { maxZoom: 16, duration: 0.8 });
  };

  return (
    <div className="leaflet-top leaflet-left" style={{ left: 48 }}>
      {/* Telefonda sağdaki Sokak/Uydu düğmesiyle çakışmasın diye genişlik ekrana göre ayarlanır */}
      <div ref={ref} className="leaflet-control w-[min(20rem,calc(100vw-14.5rem))]">
        <form onSubmit={handleSearch} className="flex bg-surface rounded-xl shadow-raised overflow-hidden ring-1 ring-line focus-within:ring-2 focus-within:ring-forest-500">
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (!e.target.value) setResults([]);
            }}
            placeholder={t('map.searchPlaceholder')}
            aria-label={t('map.searchAddress')}
            className="flex-1 min-w-0 h-11 px-3 text-body text-ink placeholder-ink-subtle focus:outline-none"
          />
          <button
            type="submit"
            disabled={searching}
            aria-label={t('map.search')}
            className="w-11 flex items-center justify-center text-ink-muted hover:text-primary disabled:text-ink-subtle"
          >
            <FiSearch size={18} aria-hidden="true" />
          </button>
        </form>
        {results.length > 0 && (
          <ul className="mt-1 bg-surface rounded-xl shadow-raised ring-1 ring-line max-h-60 overflow-auto text-body-sm">
            {results.map((item) => (
              <li key={item.place_id}>
                <button
                  type="button"
                  onClick={() => pick(item)}
                  className="w-full text-left px-3 py-2 hover:bg-forest-50 text-ink"
                >
                  {item.display_name}
                </button>
              </li>
            ))}
            <li className="flex justify-end border-t border-line">
              <button type="button" onClick={() => setResults([])} className="flex items-center gap-1 px-3 py-2 text-caption text-ink-muted hover:text-ink">
                <FiX aria-hidden="true" /> {t('common.close')}
              </button>
            </li>
          </ul>
        )}
      </div>
    </div>
  );
};

// "Konumum" butonu: tarayıcıdan izin alıp haritayı kullanıcının konumuna götürür
export const LocateButton = () => {
  const { t } = useTranslation();
  const map = useMap();
  const ref = useIsolatedControl();
  const [position, setPosition] = useState(null);
  const [locating, setLocating] = useState(false);

  const locate = () => {
    if (!navigator.geolocation) {
      toast.error(t('map.geoUnsupported'));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const latlng = [pos.coords.latitude, pos.coords.longitude + worldShiftTo(map, pos.coords.longitude)];
        setPosition(latlng);
        map.flyTo(latlng, 14, { duration: 0.8 });
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        toast.error(err.code === 1 ? t('map.geoDenied') : t('map.geoFailed'));
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <>
      <div className="leaflet-bottom leaflet-left" style={{ marginBottom: 24 }}>
        <div ref={ref} className="leaflet-control leaflet-bar">
          <button
            type="button"
            onClick={locate}
            title={t('map.myLocation')}
            aria-label={t('map.goToMyLocation')}
            className={`w-[34px] h-[34px] flex items-center justify-center bg-surface text-ink hover:text-primary ${
              locating ? 'animate-pulse' : ''
            }`}
          >
            <FiCrosshair size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
      {position && (
        <CircleMarker
          center={position}
          radius={8}
          pathOptions={{ color: '#fff', weight: 3, fillColor: '#1E5A63' /* info */, fillOpacity: 1 }}
        />
      )}
    </>
  );
};
