import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiCalendar } from 'react-icons/fi';
import StatusBadge from '../ui/StatusBadge';
import { formatEventDate, ORGANIZER_STATUS } from '../../utils/status';
import Sprout from '../ui/Sprout';
import { useTranslation } from 'react-i18next';

const FILTERS = [
  { key: 'hepsi', labelKey: 'profileEvents.all' },
  { key: 'katildiklarim', labelKey: 'profileEvents.joined' },
  { key: 'duzenlediklerim', labelKey: 'profileEvents.organized' },
];

const isOrganizedBy = (event, userId) => event.isOrganizer || Number(event.createdBy) === Number(userId);

// Kullanıcının katıldığı ve düzenlediği etkinlikler
const ProfileEventsTab = ({ events, userId }) => {
  const { t } = useTranslation();
  const [filter, setFilter] = useState('hepsi');

  if (!events || events.length === 0) {
    return (
      <div className="text-center py-8">
        <Sprout className="w-20 h-20 mx-auto mb-2" />
        <p className="text-body text-ink-muted">{t('profileEvents.empty')}</p>
      </div>
    );
  }

  const shown = events.filter((event) => {
    if (filter === 'duzenlediklerim') return isOrganizedBy(event, userId);
    if (filter === 'katildiklarim') return !isOrganizedBy(event, userId);
    return true;
  });

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4" role="group" aria-label={t('profileEvents.filter')}>
        {FILTERS.map(({ key, labelKey }) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            aria-pressed={filter === key}
            className={`btn btn-sm ${filter === key ? 'btn-primary' : 'btn-secondary'}`}
          >
            {t(labelKey)}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="text-body text-ink-muted text-center py-8">{t('profileEvents.emptyFilter')}</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {shown.map((event) => (
            <Link
              key={event.eventId}
              to={`/events/${event.eventId}`}
              className="card card-interactive overflow-hidden"
            >
              <div className="h-[140px] bg-forest-50">
                {event.coverImage ? (
                  <img src={event.coverImage} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-forest-700">
                    <FiCalendar size={32} aria-hidden="true" />
                  </div>
                )}
              </div>
              <div className="p-[14px] space-y-2">
                <h4 className="text-title-sm text-ink line-clamp-2">{event.eventName || event.title}</h4>
                <p className="flex items-center gap-1.5 text-caption text-ink-muted">
                  <FiCalendar size={14} aria-hidden="true" /> {formatEventDate(event.eventDate)}
                </p>
                {isOrganizedBy(event, userId) && <StatusBadge status={ORGANIZER_STATUS} />}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProfileEventsTab;
