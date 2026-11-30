import React from 'react';
import { FiCalendar, FiMapPin, FiUsers } from 'react-icons/fi';
import { getEventType } from '../../utils/constants';
import { resolveMediaUrl } from '../../utils/media';

// Haritada bir etkinliğe tıklanınca açılan kart
const EventPopupCard = ({ event, onDetails }) => {
  const type = getEventType(event.eventType);
  const cover = resolveMediaUrl(event.mediaList?.[0]?.filePath);
  const participantCount = event.participants?.length ?? event.participantCount ?? 0;
  const date = new Date(event.eventDate);

  return (
    <div className="w-60 -m-1">
      {cover && (
        <img
          src={cover}
          alt=""
          className="w-full h-28 object-cover rounded-t-lg"
          onError={(e) => {
            e.target.style.display = 'none';
          }}
        />
      )}
      <div className="p-1 pt-3">
        <span className={`inline-block px-2 py-0.5 text-[11px] font-medium rounded-full ${type.tagClass}`}>{type.label}</span>
        <h3 className="mt-1.5 font-semibold text-sm text-gray-900 leading-snug">{event.title || 'İsimsiz Etkinlik'}</h3>
        <ul className="mt-2 space-y-1 text-xs text-gray-600">
          <li className="flex items-center gap-1.5">
            <FiCalendar className="shrink-0" />
            {date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })},{' '}
            {date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
          </li>
          {event.location && (
            <li className="flex items-center gap-1.5">
              <FiMapPin className="shrink-0" />
              <span className="truncate">{event.location}</span>
            </li>
          )}
          <li className="flex items-center gap-1.5">
            <FiUsers className="shrink-0" />
            {participantCount} katılımcı
          </li>
        </ul>
        {event.description && <p className="mt-2 text-xs text-gray-700 line-clamp-2">{event.description}</p>}
        <button
          type="button"
          onClick={onDetails}
          className="mt-3 w-full bg-brand-600 text-white px-3 py-1.5 rounded-md text-xs font-medium hover:bg-brand-700 focus:outline-none"
        >
          Detayları Gör
        </button>
      </div>
    </div>
  );
};

export default EventPopupCard;
