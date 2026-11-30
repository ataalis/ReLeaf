import React, { useState, useEffect } from 'react';
import { DEFAULT_EVENT_IMAGE } from '../../utils/constants';
import { fallbackImage } from '../../utils/media';

// Etkinlik fotoğraflarını tam ekran gösteren pencere
const Lightbox = ({ isOpen, onClose, images, currentIndex }) => {
  const [index, setIndex] = useState(currentIndex);

  // Her açılışta tıklanan fotoğraftan başla
  useEffect(() => {
    if (isOpen) setIndex(currentIndex);
  }, [isOpen, currentIndex]);

  // Klavye: Esc kapatır, oklar fotoğraf değiştirir
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') setIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
      if (e.key === 'ArrowRight') setIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, images.length, onClose]);

  if (!isOpen) return null;

  const handlePrev = () => setIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  const handleNext = () => setIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));

  return (
    <div className="fixed inset-0 z-[9999] bg-black bg-opacity-95 flex items-center justify-center">
      <button className="absolute top-4 right-4 text-white text-4xl hover:text-gray-300" onClick={onClose}>
        &times;
      </button>

      <button className="absolute left-4 text-white text-4xl hover:text-gray-300" onClick={handlePrev}>
        &#8249;
      </button>

      <div className="max-w-5xl max-h-screen p-4">
        <img
          src={images[index]}
          alt={`Etkinlik görseli ${index + 1}`}
          className="max-h-[85vh] max-w-full object-contain"
          onError={fallbackImage(DEFAULT_EVENT_IMAGE)}
        />
      </div>

      <button className="absolute right-4 text-white text-4xl hover:text-gray-300" onClick={handleNext}>
        &#8250;
      </button>

      <div className="absolute bottom-8 text-white text-sm bg-black bg-opacity-50 px-4 py-2 rounded-full">
        {index + 1} / {images.length}
      </div>
    </div>
  );
};

export default Lightbox;
