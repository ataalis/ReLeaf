import React from 'react';
import { useTranslation } from 'react-i18next';
import { DEFAULT_EVENT_IMAGE } from '../../utils/constants';
import { fallbackImage } from '../../utils/media';

// Detay sayfasının büyük kapak görseli ve altındaki küçük resimler
const EventCoverGallery = ({ images, activeIndex, onSelect, title }) => {
  const { t } = useTranslation();
  return (
  <div className="relative h-[280px] sm:h-[400px] bg-forest-50">
    <img
      src={images[activeIndex] || DEFAULT_EVENT_IMAGE}
      alt={title || t('media.coverAlt')}
      className="w-full h-full object-cover"
      onError={fallbackImage(DEFAULT_EVENT_IMAGE)}
    />

    {images.length > 1 && (
      <div className="absolute bottom-0 left-0 right-0 bg-surface-inverse/60 p-2 flex gap-2 overflow-x-auto">
        {images.map((img, index) => (
          <button
            key={index}
            onClick={() => onSelect(index)}
            aria-label={t('media.showImage', { n: index + 1 })}
            aria-pressed={index === activeIndex}
            className={`h-14 w-20 flex-shrink-0 overflow-hidden rounded-lg border-2 ${
              index === activeIndex ? 'border-white' : 'border-transparent opacity-80 hover:opacity-100'
            }`}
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
    )}
  </div>
  );
};

export default EventCoverGallery;
