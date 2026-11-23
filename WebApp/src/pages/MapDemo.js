import React, { useState } from 'react';
import Map from '../components/Map';

const MapDemo = () => {
  const [markers, setMarkers] = useState([]);

  return (
    <div className="container mx-auto py-8 px-4">
      <h1 className="text-2xl font-bold mb-6">Harita Örneği</h1>
      
      <div className="bg-white rounded-lg shadow-md p-4 mb-8">
        <h2 className="text-xl font-semibold mb-4">Türkiye'deki Önemli Şehirler</h2>
        <div className="h-[500px]">
          <Map 
            center={[39.1667, 35.6667]} 
            zoom={6} 
            markers={markers} 
          />
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {markers.map((marker, index) => (
          <div key={index} className="bg-white rounded-lg shadow-md p-4">
            <h3 className="font-semibold mb-2">{marker.popupContent}</h3>
            <p className="text-gray-700">
              Koordinatlar: {marker.position[0]}, {marker.position[1]}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MapDemo; 