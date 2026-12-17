import React from 'react';
import { Link } from 'react-router-dom';
import { FiUsers } from 'react-icons/fi';
import { useTranslation } from 'react-i18next';
import { formatShortDate } from '../../utils/status';
import { DEFAULT_USER_IMAGE } from '../../utils/constants';
import { resolveMediaUrl, fallbackImage } from '../../utils/media';
import { Skeleton } from '../ui/Skeleton';

const ParticipantCard = ({ participant }) => {
  const { t } = useTranslation();
  const name = participant.name || participant.userName;
  return (
    <Link
      to={`/profile/${participant.userId || participant.id || participant.participantId}`}
      className="flex flex-col items-center p-3 rounded-xl border border-line hover:bg-forest-50 transition-colors"
    >
      <div className="w-14 h-14 rounded-full bg-primary-soft overflow-hidden mb-2">
        {participant.profileImage ? (
          <img
            src={resolveMediaUrl(participant.profileImage)}
            alt={name || t('common.user')}
            className="w-full h-full object-cover"
            onError={fallbackImage(DEFAULT_USER_IMAGE)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-primary text-title-sm">
            {(name || '?').charAt(0).toUpperCase()}
          </div>
        )}
      </div>
      <div className="text-center">
        <div className="text-label text-ink">{name || t('participants.unnamed')}</div>
        {participant.joinDate && (
          <div className="text-caption text-ink-muted mt-1">
            {t('participants.joinedOn', { date: formatShortDate(participant.joinDate) })}
          </div>
        )}
      </div>
    </Link>
  );
};

const EventParticipants = ({ participants, loading }) => {
  const { t } = useTranslation();
  let content;
  if (loading) {
    content = (
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3" role="status" aria-label={t('participants.loading')}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex flex-col items-center p-3 border border-line rounded-xl">
            <Skeleton className="w-14 h-14 rounded-full mb-2" />
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    );
  } else if (!participants || participants.length === 0) {
    content = <p className="text-body text-ink-muted">{t('participants.empty')}</p>;
  } else {
    content = (
      <div>
        <p className="mb-4 text-body-sm text-ink-muted">
          {t('participants.total', { count: participants.length })}
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
          {participants.map((participant, index) => (
            <ParticipantCard key={index} participant={participant} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <section className="card p-5">
      <h2 className="text-title-md text-ink mb-4 flex items-center gap-2">
        <FiUsers size={20} className="text-forest-700" aria-hidden="true" /> {t('participants.title')}
      </h2>
      {content}
    </section>
  );
};

export default EventParticipants;
