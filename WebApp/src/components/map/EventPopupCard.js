import React from 'react';
import { FiCalendar, FiMapPin, FiUsers } from 'react-icons/fi';
import { useTranslation } from 'react-i18next';
import EventTypeTag from '../ui/EventTypeTag';
import { formatEventDate } from '../../utils/status';
import { resolveMediaUrl } from '../../utils/media';

// Haritada bir etkinliğe tıklanınca açılan kart
const EventPopupCard = ({ event, onDetails }) => {
  const { t } = useTranslation();
  const cover = resolveMediaUrl(event.mediaList?.[0]?.filePath);
  const participantCount = event.participants?.length ?? event.participantCount ?? 0;

  return (
    <div className="w-60 -m-1">
      {cover && (
        <img
          src={cover}
          alt=""
          className="w-full h-28 object-cover rounded-lg"
          onError={(e) => {
            e.target.style.display = 'none';
          }}
        />
      )}
      <div className="p-1 pt-3">
        <EventTypeTag type={event.eventType} />
        <h3 className="mt-1.5 text-title-sm text-ink">{event.title || t('common.untitledEvent')}</h3>
        <ul className="mt-2 space-y-1 text-caption text-ink-muted">
          <li className="flex items-center gap-1.5">
            <FiCalendar size={14} className="shrink-0" aria-hidden="true" />
            {formatEventDate(event.eventDate)}
          </li>
          {event.location && (
            <li className="flex items-center gap-1.5">
              <FiMapPin size={14} className="shrink-0" aria-hidden="true" />
              <span className="truncate">{event.location}</span>
            </li>
          )}
          <li className="flex items-center gap-1.5">
            <FiUsers size={14} className="shrink-0" aria-hidden="true" />
            {t('common.participantCount', { count: participantCount })}
          </li>
        </ul>
        {event.description && <p className="mt-2 text-body-sm text-ink line-clamp-2">{event.description}</p>}
        <button
          type="button"
          onClick={onDetails}
          className="btn btn-primary btn-sm mt-3 w-full"
        >
          {t('map.seeDetails')}
        </button>
      </div>
    </div>
  );
};

export default EventPopupCard;
