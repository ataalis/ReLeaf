import React, { useEffect, useRef, useState } from 'react';
import { CircleMarker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { toast } from 'react-hot-toast';
import { FiCrosshair, FiSearch, FiX } from 'react-icons/fi';

// OpenStreetMap'in ücretsiz adres arama servisi (saniyede en fazla 1 istek)
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';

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
      const params = new URLSearchParams({ format: 'json', q, limit: '5', 'accept-language': 'tr' });
      const res = await fetch(`${NOMINATIM_URL}?${params}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setResults(data);
      if (data.length === 0) toast('Bu adres bulunamadı.', { icon: '🔍' });
    } catch {
      toast.error('Adres araması şu anda yapılamıyor.');
    } finally {
      setSearching(false);
    }
  };

  const pick = (item) => {
    const lat = parseFloat(item.lat);
    const lng = parseFloat(item.lon);
    const [south, north, west, east] = item.boundingbox.map(Number);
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
        <form onSubmit={handleSearch} className="flex bg-white rounded-lg shadow-md overflow-hidden ring-1 ring-black/5">
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (!e.target.value) setResults([]);
            }}
            placeholder="Adres veya yer ara…"
            aria-label="Adres ara"
            className="flex-1 min-w-0 px-3 py-2 text-sm focus:outline-none"
          />
          <button
            type="submit"
            disabled={searching}
            aria-label="Ara"
            className="px-3 text-gray-600 hover:text-brand-700 disabled:opacity-50"
          >
            <FiSearch size={16} />
          </button>
        </form>
        {results.length > 0 && (
          <ul className="mt-1 bg-white rounded-lg shadow-lg ring-1 ring-black/5 max-h-60 overflow-auto text-sm">
            {results.map((item) => (
              <li key={item.place_id}>
                <button
                  type="button"
                  onClick={() => pick(item)}
                  className="w-full text-left px-3 py-2 hover:bg-brand-50 text-gray-700"
                >
                  {item.display_name}
                </button>
              </li>
            ))}
            <li className="flex justify-end border-t border-gray-100">
              <button type="button" onClick={() => setResults([])} className="flex items-center gap-1 px-3 py-1.5 text-xs text-gray-500">
                <FiX /> Kapat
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
  const map = useMap();
  const ref = useIsolatedControl();
  const [position, setPosition] = useState(null);
  const [locating, setLocating] = useState(false);

  const locate = () => {
    if (!navigator.geolocation) {
      toast.error('Tarayıcınız konum bulmayı desteklemiyor.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const latlng = [pos.coords.latitude, pos.coords.longitude];
        setPosition(latlng);
        map.flyTo(latlng, 14, { duration: 0.8 });
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        toast.error(err.code === 1 ? 'Konum izni verilmedi.' : 'Konumunuz bulunamadı.');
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
            title="Konumum"
            aria-label="Konumuma git"
            className={`w-[34px] h-[34px] flex items-center justify-center bg-white text-gray-700 hover:text-brand-700 ${
              locating ? 'animate-pulse' : ''
            }`}
          >
            <FiCrosshair size={18} />
          </button>
        </div>
      </div>
      {position && (
        <CircleMarker
          center={position}
          radius={8}
          pathOptions={{ color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 }}
        />
      )}
    </>
  );
};
