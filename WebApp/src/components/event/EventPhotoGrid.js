import React from 'react';
import { FiImage } from 'react-icons/fi';
import { DEFAULT_EVENT_IMAGE } from '../../utils/constants';
import { fallbackImage } from '../../utils/media';

// Etkinlik galerisi: tıklanan fotoğraf tam ekran açılır
const EventPhotoGrid = ({ images, onOpen }) => {
  if (images.length === 0) return null;

  return (
    <section className="card p-5">
      <h2 className="text-title-md text-ink mb-4 flex items-center gap-2">
        <FiImage size={20} className="text-forest-700" aria-hidden="true" /> Etkinlik galerisi
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {images.map((img, index) => (
          <button
            key={index}
            type="button"
            onClick={() => onOpen(index)}
            aria-label={`${index + 1}. fotoğrafı büyüt`}
            className="relative rounded-lg overflow-hidden h-40 bg-forest-50"
          >
            <img
              src={img}
              alt=""
              className="w-full h-full object-cover"
              onError={fallbackImage(DEFAULT_EVENT_IMAGE)}
            />
          </button>
        ))}
      </div>
    </section>
  );
};

export default EventPhotoGrid;
