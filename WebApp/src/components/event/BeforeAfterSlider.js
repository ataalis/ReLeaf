import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DEFAULT_EVENT_IMAGE } from '../../utils/constants';
import { fallbackImage } from '../../utils/media';

// Sürgülü karşılaştırma: "sonra" fotoğrafı altta, "önce" fotoğrafı üstte ve sürgünün soluna kadar görünür.
// Görünmez bir range girdisi tüm alanı kaplar; fare, dokunma ve klavye (ok tuşları) ile çalışır.
const BeforeAfterSlider = ({ beforeUrl, afterUrl, className = 'h-[260px] sm:h-[380px]' }) => {
  const { t } = useTranslation();
  const [position, setPosition] = useState(50);

  return (
    <div className={`relative overflow-hidden rounded-lg bg-forest-50 select-none ${className}`}>
      <img
        src={afterUrl}
        alt={t('beforeAfter.after')}
        className="absolute inset-0 w-full h-full object-cover"
        onError={fallbackImage(DEFAULT_EVENT_IMAGE)}
        draggable={false}
      />
      <img
        src={beforeUrl}
        alt={t('beforeAfter.before')}
        className="absolute inset-0 w-full h-full object-cover"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        onError={fallbackImage(DEFAULT_EVENT_IMAGE)}
        draggable={false}
      />

      <span className="badge absolute left-3 top-3 bg-surface-inverse/70 text-white">{t('beforeAfter.before')}</span>
      <span className="badge absolute right-3 top-3 bg-primary text-white">{t('beforeAfter.after')}</span>

      {/* Ayırıcı çizgi ve tutamak */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
        style={{ left: `${position}%` }}
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-white shadow-lg flex items-center justify-center text-forest-700 text-label">
          ‹ ›
        </div>
      </div>

      <input
        type="range"
        min="0"
        max="100"
        step="1"
        value={position}
        onChange={(e) => setPosition(Number(e.target.value))}
        aria-label={t('beforeAfter.sliderLabel')}
        aria-valuetext={`${t('beforeAfter.before')} %${position}`}
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
      />
    </div>
  );
};

export default BeforeAfterSlider;
