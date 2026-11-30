import React from 'react';
import { DEFAULT_EVENT_IMAGE } from '../../utils/constants';
import { fallbackImage } from '../../utils/media';

// Detay sayfasının solundaki büyük görsel ve altındaki küçük resimler
const EventCoverGallery = ({ images, activeIndex, onSelect, title }) => (
  <div className="relative h-[400px] md:h-auto">
    <img
      src={images[activeIndex] || DEFAULT_EVENT_IMAGE}
      alt={title}
      className="w-full h-full object-cover"
      onError={fallbackImage(DEFAULT_EVENT_IMAGE)}
    />

    {images.length > 0 && (
      <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 p-2 flex space-x-2 overflow-x-auto">
        {images.map((img, index) => (
          <button
            key={index}
            onClick={() => onSelect(index)}
            className={`h-16 w-24 flex-shrink-0 overflow-hidden border-2 ${
              index === activeIndex ? 'border-brand-500' : 'border-transparent'
            }`}
          >
            <img
              src={img}
              alt={`Etkinlik görseli ${index + 1}`}
              className="w-full h-full object-cover"
              onError={fallbackImage(DEFAULT_EVENT_IMAGE)}
            />
          </button>
        ))}
      </div>
    )}
  </div>
);

export default EventCoverGallery;
