import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { FiMapPin } from 'react-icons/fi';
import { MAP_TILES } from '../../utils/constants';
import { plainEventIcon } from '../map/mapIcons';
import { WORLD_OFFSETS, WorldTracker, MapSettings } from '../map/worldCopies';

// Telefonda küçük harita sayfa kaydırmayı engellemesin
const isTouchDevice = L.Browser.mobile && L.Browser.touch;

const EventLocationMap = ({ position, title, address }) => {
  // Haritanın bulunduğu dünya kopyası; pin kopyaları buna göre kaydırılır
  const [world, setWorld] = useState(0);

  return (
    <section className="card overflow-hidden">
      <div className="h-[260px]">
        <MapContainer
          center={position}
          zoom={13}
          scrollWheelZoom={false}
          dragging={!isTouchDevice}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer attribution={MAP_TILES.street.attribution} url={MAP_TILES.street.url} />
          <MapSettings />
          <WorldTracker onWorldChange={setWorld} />
          {WORLD_OFFSETS.map((base) => world * 360 + base).map((offset) => (
            <Marker
              key={offset}
              position={[position[0], position[1] + offset]}
              icon={plainEventIcon}
            >
              <Popup>
                <div className="text-center">
                  <strong>{title}</strong>
                  <p className="text-body-sm">{address}</p>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
      {address && (
        <p className="flex items-start gap-2 px-4 py-3 border-t border-line text-body-sm text-ink-muted">
          <FiMapPin size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
          {address}
        </p>
      )}
    </section>
  );
};

export default EventLocationMap;
