import React from 'react';
import { DEFAULT_EVENT_IMAGE } from '../../utils/constants';
import { fallbackImage } from '../../utils/media';

// Etkinlik galerisi: tıklanan fotoğraf tam ekran açılır
const EventPhotoGrid = ({ images, onOpen }) => {
  if (images.length === 0) return null;

  return (
    <div className="mt-6">
      <h3 className="text-lg font-medium text-gray-800 mb-4">Etkinlik Galerisi</h3>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {images.map((img, index) => (
          <div key={index} className="relative rounded-lg overflow-hidden h-48">
            <img
              src={img}
              alt={`Etkinlik görseli ${index + 1}`}
              className="w-full h-full object-cover cursor-pointer"
              onClick={() => onOpen(index)}
              onError={fallbackImage(DEFAULT_EVENT_IMAGE)}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export default EventPhotoGrid;
