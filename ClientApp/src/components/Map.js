import React, { useState, useEffect, useRef, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, ZoomControl, useMapEvents, useMap, Rectangle } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useNavigate } from 'react-router-dom';

// Leaflet varsayılan ikon sorunu için çözüm
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png')
});

// Özel işaretleyici ikonu (yaprak/ağaç şeklinde yeşil)
const customIcon = new L.Icon({
  iconUrl: 'https://icons.iconarchive.com/icons/paomedia/small-n-flat/512/map-marker-icon.png',
  iconSize: [35, 35],
  iconAnchor: [17, 35],
  popupAnchor: [0, -35]
});

// Arama sonucu işaretleyici ikonu (alternatif yeşil)
const searchResultIcon = new L.Icon({
  iconUrl: 'https://icons.iconarchive.com/icons/icons-land/vista-map-markers/256/Map-Marker-Ball-Green-icon.png',
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -40]
});

// Seçim işaretleyici ikonu (yeşil, en büyük)
const selectionIcon = new L.Icon({
  iconUrl: 'https://cdn1.iconfinder.com/data/icons/map-markers-2/512/marker_2-512.png',
  iconSize: [50, 50],
  iconAnchor: [25, 50],
  popupAnchor: [0, -50]
});

// Harita tipi kontrolü
const MapTypeControl = ({ onMapTypeChange, currentType }) => {
  return (
    <div className="leaflet-top leaflet-right" style={{ marginTop: '60px' }}>
      <div className="leaflet-control leaflet-bar">
        <div className="bg-white rounded shadow-md p-2 flex flex-col space-y-1">
          <button
            className={`px-3 py-1 text-sm rounded ${currentType === 'street' ? 'bg-green-500 text-white' : 'bg-gray-100'}`}
            onClick={() => onMapTypeChange('street')}
          >
            Sokak
          </button>
          <button
            className={`px-3 py-1 text-sm rounded ${currentType === 'satellite' ? 'bg-green-500 text-white' : 'bg-gray-100'}`}
            onClick={() => onMapTypeChange('satellite')}
          >
            Uydu
          </button>
        </div>
      </div>
    </div>
  );
};

// Harita ayarlarını uygula
const MapSettings = ({ mapType }) => {
  const map = useMap();
  
  useEffect(() => {
    // Dünya görünümünü sınırlandır (kopyalamayı engelle)
    map.setMinZoom(2); // Minimum zoom seviyesi
    map.setMaxBounds([
      [-90, -180],
      [90, 180]
    ]);
    // Haritanın kopyalanmasını engelleme
    map.options.worldCopyJump = false;
  }, [map]);
  
  return null;
};

// Tıklama ile konum seçme bileşeni
const LocationSelector = ({ onSelectLocation, selectedLocation, setSelectedBounds }) => {
  const map = useMapEvents({
    click: (e) => {
      if (onSelectLocation) {
        const { lat, lng } = e.latlng;
        // Tıklanan noktanın etrafında küçük bir alan oluştur
        const zoom = map.getZoom();
        const offset = 0.01 / (zoom / 5);
        const bounds = [
          [lat - offset, lng - offset],
          [lat + offset, lng + offset]
        ];
        setSelectedBounds(bounds);
        // latitude ve longitude'yu nesne olarak gönder
        onSelectLocation({ latitude: lat, longitude: lng });
      }
    }
  });
  
  return null;
};

// Harita işaretleyicilerini render eden bileşen
const MarkerLayer = ({ markers, navigate }) => {
  return markers.map((marker, index) => (
    <Marker key={`marker-${marker.eventId || index}`} position={marker.position} icon={customIcon}>
      {marker.popupContent && (
        <Popup>
          <div className="text-center">
            <h3 className="font-bold text-sm">{marker.popupContent}</h3>
            {marker.eventId && (
              <button 
                onClick={() => navigate(`/events/${marker.eventId}`)}
                className="mt-2 bg-green-500 text-white px-3 py-1 rounded-md text-xs font-medium hover:bg-green-600 focus:outline-none"
              >
                Detayları Gör
              </button>
            )}
          </div>
        </Popup>
      )}
    </Marker>
  ));
};

// Konum arama için harita merkezini ayarlayan bileşen
const ChangeView = ({ center, zoom, shouldUpdate }) => {
  const map = useMap();
  
  useEffect(() => {
    if (shouldUpdate) {
      map.setView(center, zoom);
    }
  }, [center, zoom, shouldUpdate, map]);
  
  return null;
};

const Map = ({ 
  center = [41.0082, 28.9784], 
  zoom = 3, 
  markers = [], 
  onLocationSelect = null,
  onCreateEvent = null,
  autoCenter = false
}) => {
  const navigate = useNavigate();
  const [mapType, setMapType] = useState('street');
  const mapRef = useRef();
  const [searchResult, setSearchResult] = useState(null);
  const [mapCenter, setMapCenter] = useState(center);
  const [mapZoom, setMapZoom] = useState(zoom);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [selectedBounds, setSelectedBounds] = useState(null);
  const [shouldUpdateView, setShouldUpdateView] = useState(autoCenter);

  // markers değiştiğinde konsola logla
  useEffect(() => {
    console.log("Map bileşeni: Markers güncellendi", markers);
  }, [markers]);

  const handleMapTypeChange = (type) => {
    setMapType(type);
  };

  const handleSelectLocation = (position) => {
    setSelectedLocation(position);
    if (onLocationSelect) {
      onLocationSelect(position);
    }
  };

  const handleClearSelection = () => {
    setSelectedLocation(null);
    setSelectedBounds(null);
    
    if (onLocationSelect) {
      onLocationSelect(null);
    }
  };

  const handleCreateEvent = () => {
    if (selectedLocation) {
      if (onCreateEvent) {
        onCreateEvent(selectedLocation);
      }
      // Etkinlik oluşturma sayfasına yönlendir ve konum bilgisini aktar
      navigate('/create-event', { state: { location: selectedLocation } });
    }
  };

  // Farklı harita tipleri için URL'ler
  const getTileUrl = () => {
    switch(mapType) {
      case 'satellite':
        return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
      case 'street':
      default:
        return 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    }
  };

  // Farklı harita tipleri için attribution
  const getTileAttribution = () => {
    switch(mapType) {
      case 'satellite':
        return '&copy; <a href="https://www.esri.com/">Esri</a>';
      case 'street':
      default:
        return '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
    }
  };

  // Harita görünümü güncellendikten sonra otomatik merkezlemeyi kapat
  useEffect(() => {
    if (shouldUpdateView) {
      // Harita görünümü güncellendikten sonra otomatik merkezlemeyi kapat
      setShouldUpdateView(false);
    }
  }, [shouldUpdateView]);

  // Memoize edilmiş değerleri kullan
  const tileUrl = useMemo(() => getTileUrl(), [mapType]);
  const tileAttribution = useMemo(() => getTileAttribution(), [mapType]);

  return (
    <div className="relative w-full h-full">
      <MapContainer 
        center={center} 
        zoom={zoom} 
        scrollWheelZoom={true}
        className="w-full h-full rounded-lg overflow-hidden"
        style={{ aspectRatio: '16/9', minHeight: '600px', maxHeight: '100%' }}
        worldCopyJump={false}
        zoomControl={false}
        ref={mapRef}
      >
        <TileLayer
          attribution={tileAttribution}
          url={tileUrl}
        />
        
        <ZoomControl position="topleft" />
        <MapTypeControl onMapTypeChange={handleMapTypeChange} currentType={mapType} />
        <MapSettings mapType={mapType} />
        <LocationSelector 
          onSelectLocation={handleSelectLocation} 
          selectedLocation={selectedLocation} 
          setSelectedBounds={setSelectedBounds}
        />
        <ChangeView center={mapCenter} zoom={mapZoom} shouldUpdate={shouldUpdateView} />
        
        {/* Etkinlik işaretleyicileri */}
        {markers && markers.length > 0 ? (
          <MarkerLayer markers={markers} navigate={navigate} />
        ) : (
          <div className="hidden">Haritada gösterilecek etkinlik bulunamadı</div>
        )}
        
        {/* Arama sonucu işaretleyicisi */}
        {searchResult && (
          <Marker position={searchResult.position} icon={searchResultIcon}>
            <Popup>
              <div>
                <h3 className="font-bold text-sm">Arama Sonucu</h3>
                <p className="text-xs mt-1">{searchResult.popupContent}</p>
              </div>
            </Popup>
          </Marker>
        )}
        
        {/* Seçilen konum ve etkinlik oluşturma */}
        {selectedLocation && selectedLocation.latitude && selectedLocation.longitude && (
          <Marker position={[selectedLocation.latitude, selectedLocation.longitude]} icon={selectionIcon}>
            <Popup>
              <div className="text-center">
                <h3 className="font-bold text-sm">Seçilen Konum</h3>
                <p className="text-xs mt-1">{selectedLocation.latitude.toFixed(4)}, {selectedLocation.longitude.toFixed(4)}</p>
                <div className="mt-2 flex flex-col space-y-2">
                  <button 
                    onClick={handleCreateEvent}
                    className="bg-green-500 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-green-600 focus:outline-none"
                  >
                    Etkinlik Oluştur
                  </button>
                </div>
              </div>
            </Popup>
          </Marker>
        )}
        
        {/* Seçilen alan vurgusu */}
        {selectedBounds && (
          <Rectangle 
            bounds={selectedBounds} 
            pathOptions={{ color: '#10B981', weight: 2, opacity: 0.7, fillOpacity: 0.2 }}
          />
        )}
      </MapContainer>
      
      {/* Kontrol paneli - Sadece Seçimi Temizle butonu */}
      {selectedLocation && (
        <div className="absolute bottom-4 right-4 z-[1000]">
          <button 
            onClick={handleClearSelection}
            className="bg-white text-gray-700 px-3 py-1 rounded-md text-sm font-medium hover:bg-gray-100 focus:outline-none shadow-md border border-gray-200"
          >
            Seçimi Temizle
          </button>
        </div>
      )}
    </div>
  );
};

export default Map; 