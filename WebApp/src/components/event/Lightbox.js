import React, { useState, useEffect } from 'react';
import { FiX, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { useTranslation } from 'react-i18next';
import { DEFAULT_EVENT_IMAGE } from '../../utils/constants';
import { fallbackImage } from '../../utils/media';

// Etkinlik fotoğraflarını tam ekran gösteren pencere
const Lightbox = ({ isOpen, onClose, images, currentIndex }) => {
  const { t } = useTranslation();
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
    <div className="fixed inset-0 z-[9999] bg-surface-inverse/95 flex items-center justify-center" role="dialog" aria-modal="true" aria-label={t('media.viewer')}>
      <button className="absolute top-4 right-4 w-12 h-12 flex items-center justify-center rounded-full text-white hover:bg-white/10" onClick={onClose} aria-label={t('common.close')}>
        <FiX size={28} aria-hidden="true" />
      </button>

      <button className="absolute left-4 w-12 h-12 flex items-center justify-center rounded-full text-white hover:bg-white/10" onClick={handlePrev} aria-label={t('media.previous')}>
        <FiChevronLeft size={32} aria-hidden="true" />
      </button>

      <div className="max-w-5xl max-h-screen p-4">
        <img
          src={images[index]}
          alt={t('media.eventImage', { n: index + 1 })}
          className="max-h-[85vh] max-w-full object-contain"
          onError={fallbackImage(DEFAULT_EVENT_IMAGE)}
        />
      </div>

      <button className="absolute right-4 w-12 h-12 flex items-center justify-center rounded-full text-white hover:bg-white/10" onClick={handleNext} aria-label={t('media.next')}>
        <FiChevronRight size={32} aria-hidden="true" />
      </button>

      <div className="absolute bottom-8 text-white text-body-sm tabular-nums bg-surface-inverse/60 px-4 py-2 rounded-full">
        {index + 1} / {images.length}
      </div>
    </div>
  );
};

export default Lightbox;
