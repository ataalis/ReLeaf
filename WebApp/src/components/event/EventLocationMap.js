import React from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { MAP_TILES } from '../../utils/constants';
import { eventIcon } from '../map/mapIcons';

// Telefonda küçük harita sayfa kaydırmayı engellemesin
const isTouchDevice = L.Browser.mobile && L.Browser.touch;

const EventLocationMap = ({ position, title, address }) => (
  <div className="p-6 border-t border-gray-200">
    <h2 className="text-xl font-semibold text-gray-800 mb-4">Etkinlik Konumu</h2>
    <div className="h-[300px] rounded-lg overflow-hidden">
      <MapContainer
        center={position}
        zoom={13}
        scrollWheelZoom={false}
        dragging={!isTouchDevice}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution={MAP_TILES.street.attribution}
          url={MAP_TILES.street.url}
        />
        <Marker position={position} icon={eventIcon}>
          <Popup>
            <div className="text-center">
              <strong>{title}</strong>
              <p className="text-sm">{address}</p>
            </div>
          </Popup>
        </Marker>
      </MapContainer>
    </div>
  </div>
);

export default EventLocationMap;
