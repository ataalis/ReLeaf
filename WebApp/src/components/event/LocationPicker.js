import React from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { MAP_TILES, MAP_DEFAULT_CENTER } from '../../utils/constants';
import { selectionIcon } from '../map/mapIcons';

const ClickHandler = ({ onChange }) => {
  const map = useMapEvents({
    click: (e) => {
      map.scrollWheelZoom.enable();
      onChange({ latitude: e.latlng.lat, longitude: e.latlng.lng });
    },
    mouseout: () => map.scrollWheelZoom.disable(),
  });
  return null;
};

// Formun içindeki küçük harita: tıklanan nokta etkinlik konumu olur
const LocationPicker = ({ value, onChange }) => {
  const hasValue = value && value.latitude != null && value.longitude != null;
  const center = hasValue ? [value.latitude, value.longitude] : MAP_DEFAULT_CENTER;

  return (
    <div>
      <div className="h-[300px] rounded-xl overflow-hidden border border-line">
        <MapContainer center={center} zoom={hasValue ? 13 : 5} scrollWheelZoom={false} className="w-full h-full">
          <TileLayer attribution={MAP_TILES.street.attribution} url={MAP_TILES.street.url} />
          <ClickHandler onChange={onChange} />
          {hasValue && <Marker position={[value.latitude, value.longitude]} icon={selectionIcon} />}
        </MapContainer>
      </div>
      <p className="mt-2 text-body-sm text-ink-muted">
        {hasValue
          ? `Seçilen konum: ${Number(value.latitude).toFixed(5)}, ${Number(value.longitude).toFixed(5)} — değiştirmek için haritada başka bir yere tıklayın.`
          : 'Etkinliğin yapılacağı yeri haritaya tıklayarak seçin.'}
      </p>
    </div>
  );
};

export default LocationPicker;
