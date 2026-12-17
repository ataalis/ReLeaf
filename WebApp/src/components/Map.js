import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, ZoomControl, useMapEvents, useMap } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MAP_TILES } from '../utils/constants';
import { getEventIcon, isEventSoon, selectionIcon, createClusterIcon } from './map/mapIcons';
import EventPopupCard from './map/EventPopupCard';
import { AddressSearch, LocateButton } from './map/MapSearchControls';

// Dokunmatik telefon/tablet mi? Bu cihazlarda harita, sayfa kaydırmayı engellemesin diye kilitli başlar.
const isTouchDevice = L.Browser.mobile && L.Browser.touch;

// Sokak / Uydu seçimi
const MapTypeControl = ({ onMapTypeChange, currentType }) => {
  const { t } = useTranslation();
  // Düğmelere tıklanınca harita bunu konum seçimi saymasın
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) {
      L.DomEvent.disableClickPropagation(ref.current);
    }
  }, []);

  return (
    <div className="leaflet-top leaflet-right">
      <div ref={ref} className="leaflet-control">
        <div className="bg-surface rounded-xl shadow-raised p-1 flex">
          {[
            { type: 'street', label: t('map.street') },
            { type: 'satellite', label: t('map.satellite') },
          ].map(({ type, label }) => (
            <button
              key={type}
              type="button"
              className={`px-3 h-9 text-label rounded-lg transition-colors ${
                currentType === type ? 'bg-primary-soft text-primary' : 'text-ink-muted hover:bg-forest-50 hover:text-primary'
              }`}
              onClick={() => onMapTypeChange(type)}
              aria-pressed={currentType === type}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

// Pinlerin çizildiği dünya kopyaları: haritanın o an bulunduğu dünya ve sağ/sol komşuları.
// Harita bir dünya sınırını geçince kopyalar onunla birlikte kayar; komşular zaten çizili
// olduğu için ekrandaki hiçbir pin kaybolmaz. Etkinlik verisi tek kez tutulur.
const WORLD_OFFSETS = [-360, 0, 360];

// Haritanın merkezinin bulunduğu dünya kopyasını izler (0: ana dünya, 1: sağdaki, -1: soldaki...)
const WorldTracker = ({ onWorldChange }) => {
  const map = useMap();

  useEffect(() => {
    const update = () => onWorldChange(Math.round(map.getCenter().lng / 360));
    update();
    map.on('move', update);
    return () => {
      map.off('move', update);
    };
  }, [map, onWorldChange]);

  return null;
};

// Harita yatayda sonsuz döner; sınır yalnızca dikeyde (kutuplarda gri boşluk çıkmasın)
const MapSettings = () => {
  const map = useMap();

  useEffect(() => {
    // En uzak yakınlaştırma kutunun boyutuna göre: dünya hiçbir zaman kutudan dar/kısa olmasın,
    // böylece aynı kıta ekranda iki kez görünmez. Her yakınlaştırma seviyesinde dünya 256 * 2^z piksel.
    const updateMinZoom = () => {
      const { x, y } = map.getSize();
      const side = Math.max(x, y);
      if (!side) return;
      // Tam sayıya yukarı yuvarlanır: kümeleme kütüphanesi (markercluster) küsuratlı minZoom'da
      // diğerlerinden uzak, tek başına duran pinleri hiç çizmiyor.
      map.setMinZoom(Math.max(0, Math.ceil(Math.log2(side / 256))));
    };
    updateMinZoom();
    map.on('resize', updateMinZoom);

    // Yatayda pratikte sınırsız. Harita hiçbir zaman geri ışınlanmaz (worldCopyJump kapalı):
    // ışınlama karoları baştan yükletip ekranı bir an griye boyuyordu.
    map.setMaxBounds([
      [-85, -100000],
      [85, 100000],
    ]);
    map.options.maxBoundsViscosity = 1.0;

    return () => {
      map.off('resize', updateMinZoom);
    };
  }, [map]);

  return null;
};

// Masaüstü: fare tekerleği sayfayı kaydırsın; haritaya tıklanınca yakınlaştırma açılır,
// fare haritadan çıkınca tekrar kapanır.
const ScrollWheelGuard = () => {
  const map = useMapEvents({
    click: () => map.scrollWheelZoom.enable(),
    mouseout: () => map.scrollWheelZoom.disable(),
  });
  return null;
};

// Dokunmatik cihazlarda haritanın kilidini aç/kapat
const TouchLock = ({ locked }) => {
  const map = useMap();

  useEffect(() => {
    if (!isTouchDevice) return;
    if (locked) {
      map.dragging.disable();
      map.touchZoom.disable();
    } else {
      map.dragging.enable();
      map.touchZoom.enable();
    }
  }, [locked, map]);

  return null;
};

// Haritaya tıklayarak konum seçme
const LocationSelector = ({ onSelectLocation }) => {
  useMapEvents({
    click: (e) => {
      // Açılır penceredeki bir düğmeye (ör. "Vazgeç") tıklanınca pencere kapanıp düğme sayfadan
      // kalkıyor; Leaflet bu tıklamayı haritaya geçirmesin, yeni konum seçilmesin.
      const target = e.originalEvent?.target;
      if (target && (!target.isConnected || target.closest('.leaflet-popup'))) return;

      // İşaretçi tıklanan kopyada durur; kaydedilen boylam handleSelectLocation'da -180..180'e çekilir
      onSelectLocation({ latitude: e.latlng.lat, longitude: e.latlng.lng });
    },
  });
  return null;
};

// autoCenter açıkken haritayı verilen merkeze taşı
const ChangeView = ({ center, zoom, shouldUpdate }) => {
  const map = useMap();

  useEffect(() => {
    if (shouldUpdate) {
      map.setView(center, zoom);
    }
  }, [center, zoom, shouldUpdate, map]);

  return null;
};

// Seçilen konum: işaretçi ve otomatik açılan "Burada etkinlik oluştur" kartı
const SelectionMarker = ({ location, onCreateEvent, onClear }) => {
  const { t } = useTranslation();
  const markerRef = useRef(null);

  useEffect(() => {
    markerRef.current?.openPopup();
  }, [location]);

  return (
    <Marker
      ref={markerRef}
      position={[location.latitude, location.displayLongitude ?? location.longitude]}
      icon={selectionIcon}
    >
      <Popup closeButton={false} minWidth={200} autoPanPaddingTopLeft={[20, 70]}>
        <div className="text-center">
          <h3 className="text-title-sm text-ink">{t('map.selectedLocation')}</h3>
          {location.label && <p className="text-body-sm text-ink mt-1 line-clamp-2">{location.label}</p>}
          <p className="text-caption text-ink-muted mt-1 tabular-nums">
            {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
          </p>
          <button
            type="button"
            onClick={onCreateEvent}
            className="btn btn-primary btn-sm mt-3 w-full"
          >
            {t('map.createHere')}
          </button>
          <button
            type="button"
            onClick={onClear}
            className="btn btn-ghost btn-sm mt-1 w-full"
          >
            {t('common.cancel')}
          </button>
        </div>
      </Popup>
    </Marker>
  );
};

const Map = ({
  center = [41.0082, 28.9784],
  zoom = 3,
  markers = [],
  onLocationSelect = null,
  onCreateEvent = null,
  autoCenter = false,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [mapType, setMapType] = useState('street');
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [shouldUpdateView, setShouldUpdateView] = useState(autoCenter);
  const [touchLocked, setTouchLocked] = useState(isTouchDevice);
  // Haritanın bulunduğu dünya kopyası; pin kopyaları buna göre kaydırılır
  const [world, setWorld] = useState(0);
  const handleWorldChange = useCallback((w) => setWorld(w), []);

  // Pin konumları kopya başına bir kez oluşturulur ve aynı dizi tekrar verilir. Her çizimde yeni
  // dizi verilirse react-leaflet bunu "pin taşındı" sayıyor, kümeleme katmanı da ekrandaki pinleri
  // çıkarıp yeniden ekliyordu (dünya sınırı geçilirken pinler kayıp yeniden yükleniyor gibiydi).
  const positionCache = useRef(new window.Map());
  const getPosition = (key, lat, lng) => {
    const cached = positionCache.current.get(key);
    if (cached && cached[0] === lat && cached[1] === lng) return cached;
    const position = [lat, lng];
    positionCache.current.set(key, position);
    return position;
  };

  // İlk merkezleme yapıldıktan sonra otomatik merkezlemeyi kapat
  useEffect(() => {
    if (shouldUpdateView) {
      setShouldUpdateView(false);
    }
  }, [shouldUpdateView]);

  // position.longitude, tıklanan/gidilen dünya kopyasındaki boylamdır (ör. 390).
  // İşaretçi orada çizilir; kaydedilen ve üst bileşene giden boylam -180..180 aralığındadır.
  const handleSelectLocation = (position) => {
    const longitude = L.latLng(position.latitude, position.longitude).wrap().lng;
    const wrapped = { ...position, longitude };
    setSelectedLocation({ ...wrapped, displayLongitude: position.longitude });
    if (onLocationSelect) {
      onLocationSelect(wrapped);
    }
  };

  const handleClearSelection = () => {
    setSelectedLocation(null);
    if (onLocationSelect) {
      onLocationSelect(null);
    }
  };

  const handleCreateEvent = () => {
    if (!selectedLocation) return;
    const location = {
      latitude: selectedLocation.latitude,
      longitude: selectedLocation.longitude,
      // Adres aramasıyla seçildiyse formdaki adres alanı dolu gelir
      address: selectedLocation.label || '',
    };
    // Yönlendirmeyi tek bir yer yapmalı: üst bileşen yönetiyorsa ona bırak,
    // aksi halde sayfa geçmişine /create-event iki kez eklenir ve "Vazgeç" iki basış ister.
    if (onCreateEvent) {
      onCreateEvent(location);
      return;
    }
    navigate('/create-event', { state: { location } });
  };

  const tiles = MAP_TILES[mapType] || MAP_TILES.street;

  return (
    <div className="relative w-full h-full">
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={false}
        dragging={!isTouchDevice}
        touchZoom={!isTouchDevice}
        className="w-full h-full"
        zoomControl={false}
      >
        <TileLayer
          key={mapType}
          attribution={tiles.attribution}
          url={tiles.url}
          {...(tiles.subdomains ? { subdomains: tiles.subdomains } : {})}
        />

        <ZoomControl position="topleft" />
        <AddressSearch onPick={onLocationSelect ? handleSelectLocation : undefined} />
        <LocateButton />
        <MapTypeControl onMapTypeChange={setMapType} currentType={mapType} />
        <MapSettings />
        <WorldTracker onWorldChange={handleWorldChange} />
        <ScrollWheelGuard />
        <TouchLock locked={touchLocked} />
        {onLocationSelect && <LocationSelector onSelectLocation={handleSelectLocation} />}
        <ChangeView center={center} zoom={zoom} shouldUpdate={shouldUpdateView} />

        {/* Etkinlikler: yakın olanlar sayılı balonlarda toplanır */}
        {markers.length > 0 && (
          <MarkerClusterGroup
            chunkedLoading
            showCoverageOnHover={false}
            maxClusterRadius={50}
            iconCreateFunction={createClusterIcon}
          >
            {markers.flatMap((marker, index) => WORLD_OFFSETS.map((base) => world * 360 + base).map((offset) => (
              <Marker
                key={`marker-${marker.eventId || index}-${offset}`}
                position={getPosition(
                  `marker-${marker.eventId || index}-${offset}`,
                  marker.position[0],
                  marker.position[1] + offset
                )}
                icon={getEventIcon(marker.event?.eventType, { soon: isEventSoon(marker.event) })}
              >
                {marker.event ? (
                  <Popup minWidth={240} maxWidth={260} autoPanPaddingTopLeft={[20, 70]}>
                    <EventPopupCard event={marker.event} onDetails={() => navigate(`/events/${marker.eventId}`)} />
                  </Popup>
                ) : marker.popupContent && (
                  <Popup>
                    <div className="text-center">
                      <h3 className="text-title-sm text-ink">{marker.popupContent}</h3>
                      {marker.eventId && (
                        <button
                          type="button"
                          onClick={() => navigate(`/events/${marker.eventId}`)}
                          className="btn btn-primary btn-sm mt-2"
                        >
                          {t('map.seeDetails')}
                        </button>
                      )}
                    </div>
                  </Popup>
                )}
              </Marker>
            )))}
          </MarkerClusterGroup>
        )}

        {selectedLocation && (
          <SelectionMarker
            location={selectedLocation}
            onCreateEvent={handleCreateEvent}
            onClear={handleClearSelection}
          />
        )}
      </MapContainer>

      {/* Dokunmatik cihazlarda: kilitliyken sayfa rahatça kaydırılır, dokununca harita açılır */}
      {isTouchDevice && touchLocked && (
        <button
          type="button"
          onClick={() => setTouchLocked(false)}
          className="absolute inset-0 z-[1000] flex items-end justify-center pb-6 bg-transparent"
          aria-label={t('map.tapToUse')}
        >
          <span className="bg-surface-inverse/80 text-white text-label px-4 py-2 rounded-full shadow-raised">
            {t('map.tapToUse')}
          </span>
        </button>
      )}
      {isTouchDevice && !touchLocked && (
        <button
          type="button"
          onClick={() => setTouchLocked(true)}
          className="btn btn-secondary btn-sm absolute bottom-3 left-3 z-[1000] shadow-raised"
        >
          {t('map.lock')}
        </button>
      )}

      {selectedLocation && (
        <div className="absolute bottom-3 right-3 z-[1000]">
          <button
            type="button"
            onClick={handleClearSelection}
            className="btn btn-secondary btn-sm shadow-raised"
          >
            {t('map.clearSelection')}
          </button>
        </div>
      )}
    </div>
  );
};

export default Map;
