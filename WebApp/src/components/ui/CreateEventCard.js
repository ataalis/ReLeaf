import React from 'react';
import { FiPlus } from 'react-icons/fi';
import { useTranslation } from 'react-i18next';

// Izgarada boş kalan yere konan kesikli çerçeveli "Etkinlik oluştur" kartı
const CreateEventCard = ({ onClick }) => {
  const { t } = useTranslation();
  return (
  <button
    type="button"
    onClick={onClick}
    className="group flex w-full min-h-[260px] flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-line-strong bg-surface/60 p-6 text-center transition-[colors,transform] duration-200 hover:-translate-y-1 hover:border-forest-500 hover:bg-forest-50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-forest-500"
  >
    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary transition-transform duration-200 group-hover:scale-110 group-hover:rotate-90">
      <FiPlus size={24} aria-hidden="true" />
    </span>
    <span className="text-title-sm text-ink">{t('common.createEvent')}</span>
    <span className="text-body-sm text-ink-muted max-w-[220px]">
      {t('createCard.text')}
    </span>
  </button>
  );
};

export default CreateEventCard;
