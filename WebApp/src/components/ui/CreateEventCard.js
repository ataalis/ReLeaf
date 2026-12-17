import React from 'react';
import { FiPlus } from 'react-icons/fi';

// Izgarada boş kalan yere konan kesikli çerçeveli "Etkinlik oluştur" kartı
const CreateEventCard = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="group flex w-full min-h-[260px] flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-line-strong bg-surface/60 p-6 text-center transition-[colors,transform] duration-200 hover:-translate-y-1 hover:border-forest-500 hover:bg-forest-50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-forest-500"
  >
    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary transition-transform duration-200 group-hover:scale-110 group-hover:rotate-90">
      <FiPlus size={24} aria-hidden="true" />
    </span>
    <span className="text-title-sm text-ink">Etkinlik oluştur</span>
    <span className="text-body-sm text-ink-muted max-w-[220px]">
      Mahallende temizlik ya da ağaç dikimi mi planlıyorsun? Gönüllüleri davet et.
    </span>
  </button>
);

export default CreateEventCard;
