import React from 'react';
import { Link } from 'react-router-dom';
import { FiBriefcase, FiCalendar, FiMapPin, FiUsers } from 'react-icons/fi';
import VerifiedBadge from '../org/VerifiedBadge';
import EventTypeTag, { getEventTypeIcon } from './EventTypeTag';
import StatusBadge from './StatusBadge';
import { formatEventDate } from '../../utils/status';
import { getEventType } from '../../utils/constants';
import Illustration from '../illustrations/Illustration';
import { useTranslation } from 'react-i18next';
import { getShowcasePair, toEventPhotos } from '../../utils/beforeAfter';

// Fotoğrafı olmayan etkinlikler için türe özel illüstrasyon kapakları.
// Henüz yalnızca ağaçlandırma çizimi var; diğer türler ikonla devam eder.
const TYPE_COVERS = { agaclandirma: 'cardTree' };

// Önce ve sonra fotoğrafı olan etkinliklerde kapak ikiye bölünür: solda önce, sağda sonra
const BeforeAfterCover = ({ before, after }) => {
  const { t } = useTranslation();
  return (
    <div className="relative grid h-full grid-cols-2 gap-0.5 bg-white" role="img" aria-label={t('beforeAfter.cardAlt')}>
      {[[before, 'before'], [after, 'after']].map(([photo, phase]) => (
        <div key={phase} className="relative overflow-hidden">
          <img
            src={photo.url}
            alt=""
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
          <span
            className={`badge absolute bottom-2 ${phase === 'before' ? 'left-2 bg-surface-inverse/70' : 'right-2 bg-primary'} text-white`}
          >
            {t(`beforeAfter.${phase}`)}
          </span>
        </div>
      ))}
    </div>
  );
};

const MetaRow = ({ icon: Icon, children }) => (
  <p className="flex items-center gap-1.5 text-caption text-ink-muted min-w-0">
    <Icon size={14} className="shrink-0" aria-hidden="true" />
    <span className="truncate">{children}</span>
  </p>
);

// event-card (DESIGN.md): kapak, tür etiketi, başlık, meta satırları, varsa durum.
// Kartın tamamı etkinlik detayına giden bir bağlantıdır.
// Kuruluş adına açılan etkinliklerde kuruluş adı da görünür (kuruluşun kendi sayfasında gizlenir).
const EventCard = ({ event, participantCount = 0, status, hideOrganization = false }) => {
  const { t } = useTranslation();
  const title = event.eventName || event.title || t('common.untitledEvent');
  const TypeIcon = getEventTypeIcon(event.eventType);
  const location = event.locationAddress || event.location;
  const { before, after } = getShowcasePair(event, toEventPhotos(event.mediaList));

  return (
    <Link
      to={`/events/${event.eventId}`}
      className="card card-interactive group flex w-full flex-col overflow-hidden focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-forest-500"
    >
      <div className="h-[140px] bg-forest-50 overflow-hidden">
        {before && after ? (
          <BeforeAfterCover before={before} after={after} />
        ) : event.eventPhoto ? (
          <img
            src={event.eventPhoto}
            alt=""
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : TYPE_COVERS[getEventType(event.eventType).value] ? (
          <Illustration
            name={TYPE_COVERS[getEventType(event.eventType).value]}
            animated={false}
            align="xMidYMax"
            className="transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-forest-700">
            <TypeIcon size={32} aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2 p-[14px]">
        <div>
          <EventTypeTag type={event.eventType} />
        </div>
        <h3 className="text-title-sm text-ink line-clamp-2 group-hover:text-primary">{title}</h3>
        <div className="space-y-1">
          {event.organization && !hideOrganization && (
            <p className="flex items-center gap-1.5 text-caption text-ink min-w-0">
              <FiBriefcase size={14} className="shrink-0 text-forest-700" aria-hidden="true" />
              <span className="truncate">{event.organization.name}</span>
              {event.organization.isVerified && <VerifiedBadge size={13} />}
            </p>
          )}
          <MetaRow icon={FiCalendar}>{formatEventDate(event.eventDate)}</MetaRow>
          {location && <MetaRow icon={FiMapPin}>{location}</MetaRow>}
          <MetaRow icon={FiUsers}>
            {t('common.participantCount', { count: participantCount })}
          </MetaRow>
        </div>
        {status && (
          <div>
            <StatusBadge status={status} />
          </div>
        )}
      </div>
    </Link>
  );
};

export default EventCard;
