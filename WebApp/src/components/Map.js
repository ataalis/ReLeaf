import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, ZoomControl, useMapEvents, useMap } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useNavigate } from 'react-router-dom';
import { MAP_TILES } from '../utils/constants';
import { eventIcon, selectionIcon, createClusterIcon } from './map/mapIcons';
import EventPopupCard from './map/EventPopupCard';
import { AddressSearch, LocateButton } from './map/MapSearchControls';

// Dokunmatik telefon/tablet mi? Bu cihazlarda harita, sayfa kaydırmayı engellemesin diye kilitli başlar.
const isTouchDevice = L.Browser.mobile && L.Browser.touch;

// Sokak / Uydu seçimi
const MapTypeControl = ({ onMapTypeChange, currentType }) => (
  <div className="leaflet-top leaflet-right">
    <div className="leaflet-control">
      <div className="bg-white rounded-lg shadow-md p-1 flex">
        {[
          { type: 'street', label: 'Sokak' },
          { type: 'satellite', label: 'Uydu' },
        ].map(({ type, label }) => (
          <button
            key={type}
            type="button"
            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
              currentType === type ? 'bg-brand-600 text-white' : 'text-gray-700 hover:bg-gray-100'
            }`}
            onClick={() => onMapTypeChange(type)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  </div>
);

// Dünya sınırlarını ayarla (haritanın yan yana kopyalanmasını engelle)
const MapSettings = () => {
  const map = useMap();

  useEffect(() => {
    map.setMinZoom(2);
    map.setMaxBounds([
      [-90, -180],
      [90, 180],
    ]);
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
      const { lat, lng } = e.latlng;
      onSelectLocation({ latitude: lat, longitude: lng });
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
  const markerRef = useRef(null);

  useEffect(() => {
    markerRef.current?.openPopup();
  }, [location]);

  return (
    <Marker ref={markerRef} position={[location.latitude, location.longitude]} icon={selectionIcon}>
      <Popup closeButton={false} minWidth={200} autoPanPaddingTopLeft={[20, 70]}>
        <div className="text-center">
          <h3 className="font-semibold text-sm text-gray-900">Seçilen Konum</h3>
          {location.label && <p className="text-xs text-gray-700 mt-1 line-clamp-2">{location.label}</p>}
          <p className="text-xs text-gray-500 mt-1">
            {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
          </p>
          <button
            type="button"
            onClick={onCreateEvent}
            className="mt-3 w-full bg-brand-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-brand-700 focus:outline-none"
          >
            Burada Etkinlik Oluştur
          </button>
          <button
            type="button"
            onClick={onClear}
            className="mt-2 w-full text-gray-500 text-xs hover:text-gray-700"
          >
            Vazgeç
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
  const navigate = useNavigate();
  const [mapType, setMapType] = useState('street');
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [shouldUpdateView, setShouldUpdateView] = useState(autoCenter);
  const [touchLocked, setTouchLocked] = useState(isTouchDevice);

  // İlk merkezleme yapıldıktan sonra otomatik merkezlemeyi kapat
  useEffect(() => {
    if (shouldUpdateView) {
      setShouldUpdateView(false);
    }
  }, [shouldUpdateView]);

  const handleSelectLocation = (position) => {
    setSelectedLocation(position);
    if (onLocationSelect) {
      onLocationSelect(position);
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
    if (onCreateEvent) {
      onCreateEvent(selectedLocation);
    }
    navigate('/create-event', {
      state: {
        location: {
          latitude: selectedLocation.latitude,
          longitude: selectedLocation.longitude,
          // Adres aramasıyla seçildiyse formdaki adres alanı dolu gelir
          address: selectedLocation.label || '',
        },
      },
    });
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
        worldCopyJump={false}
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
            {markers.map((marker, index) => (
              <Marker
                key={`marker-${marker.eventId || index}`}
                position={marker.position}
                icon={eventIcon}
              >
                {marker.event ? (
                  <Popup minWidth={240} maxWidth={260} autoPanPaddingTopLeft={[20, 70]}>
                    <EventPopupCard event={marker.event} onDetails={() => navigate(`/events/${marker.eventId}`)} />
                  </Popup>
                ) : marker.popupContent && (
                  <Popup>
                    <div className="text-center">
                      <h3 className="font-bold text-sm">{marker.popupContent}</h3>
                      {marker.eventId && (
                        <button
                          type="button"
                          onClick={() => navigate(`/events/${marker.eventId}`)}
                          className="mt-2 bg-brand-600 text-white px-3 py-1 rounded-md text-xs font-medium hover:bg-brand-700 focus:outline-none"
                        >
                          Detayları Gör
                        </button>
                      )}
                    </div>
                  </Popup>
                )}
              </Marker>
            ))}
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
          aria-label="Haritayı kullanmak için dokunun"
        >
          <span className="bg-gray-900/75 text-white text-sm font-medium px-4 py-2 rounded-full shadow-lg">
            Haritayı kullanmak için dokunun
          </span>
        </button>
      )}
      {isTouchDevice && !touchLocked && (
        <button
          type="button"
          onClick={() => setTouchLocked(true)}
          className="absolute bottom-4 left-4 z-[1000] bg-white text-gray-700 px-3 py-1.5 rounded-md text-sm font-medium shadow-md border border-gray-200"
        >
          Haritayı Kilitle
        </button>
      )}

      {selectedLocation && (
        <div className="absolute bottom-4 right-4 z-[1000]">
          <button
            type="button"
            onClick={handleClearSelection}
            className="bg-white text-gray-700 px-3 py-1.5 rounded-md text-sm font-medium hover:bg-gray-100 focus:outline-none shadow-md border border-gray-200"
          >
            Seçimi Temizle
          </button>
        </div>
      )}
    </div>
  );
};

export default Map;
