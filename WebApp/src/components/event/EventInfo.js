import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiCalendar, FiMapPin, FiUser, FiUsers, FiAward, FiEdit2, FiCheckCircle, FiClock, FiLogIn, FiBriefcase } from 'react-icons/fi';
import { useTranslation } from 'react-i18next';
import StatusBadge from '../ui/StatusBadge';
import AnimatedNumber from '../ui/AnimatedNumber';
import { formatEventDate, PARTICIPATING_STATUS } from '../../utils/status';
import { isAwaitingCompletion, MIN_PARTICIPANTS_FOR_POINTS } from '../../utils/events';
import VerifiedBadge from '../org/VerifiedBadge';

const InfoRow = ({ icon: Icon, label, children }) => (
  <div className="flex items-start gap-3 py-2.5">
    <Icon size={18} className="mt-0.5 shrink-0 text-forest-700" aria-hidden="true" />
    <div className="min-w-0">
      <div className="text-caption text-ink-muted">{label}</div>
      <div className="text-body text-ink break-words">{children}</div>
    </div>
  </div>
);

// Etkinlik detayının sağ sütunu: tarih/konum/organizatör ve katıl/tamamla eylemleri.
// Sayfa girişsiz de açılır; giriş yapmamış ziyaretçi katılmak için giriş sayfasına
// yönlendirilir ve giriş sonrası bu sayfaya geri döner.
const EventInfo = ({
  event,
  currentUser,
  isParticipant,
  isOrganizer,
  joining,
  completing,
  participantCount,
  onJoin,
  onLeave,
  onComplete,
}) => {
  const { t } = useTranslation();
  const location = useLocation();
  // Başlama saati geçince katılma ve ayrılma kapanır; backend de aynı kuralı uygular
  const awaitingCompletion = isAwaitingCompletion(event);
  const canAct = !event.isCompleted && !awaitingCompletion;

  return (
    <div className="card p-5">
      <div className="divide-y divide-line">
        <InfoRow icon={FiCalendar} label={t('eventInfo.date')}>
          {formatEventDate(event.eventDate)}
        </InfoRow>
        <InfoRow icon={FiMapPin} label={t('eventForm.location')}>
          {event.locationAddress || event.location || t('eventInfo.notSpecified')}
        </InfoRow>
        {event.organization && (
          <InfoRow icon={FiBriefcase} label={t('eventInfo.organizedBy')}>
            <Link to={`/org/${event.organization.slug}`} className="link inline-flex items-center gap-1.5">
              {event.organization.name}
              {event.organization.isVerified && <VerifiedBadge size={15} />}
            </Link>
          </InfoRow>
        )}
        <InfoRow icon={FiUser} label={event.organization ? t('eventInfo.contactPerson') : t('status.organizer')}>
          {event.creator ? (
            <Link to={`/profile/${event.creator.userId}`} className="link">
              {event.creator.name} {event.creator.surname}
            </Link>
          ) : (
            t('eventInfo.notSpecified')
          )}
        </InfoRow>
        <InfoRow icon={FiUsers} label={t('eventInfo.participation')}>
          <AnimatedNumber value={participantCount} /> {t('eventInfo.participantsWord', { count: participantCount })}
          {event.maxParticipants ? (
            <span className="text-ink-muted">
              {' '}
              {t('eventInfo.maxParticipants', { count: event.maxParticipants })}
            </span>
          ) : null}
        </InfoRow>
        <InfoRow icon={FiAward} label={t('eventInfo.points')}>
          {t('eventInfo.pointsValue', { count: 100 })}
        </InfoRow>
      </div>

      <div className="mt-4 space-y-2">
        {event.isCompleted && (
          <div className="alert alert-notice">
            <FiCheckCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            {participantCount >= MIN_PARTICIPANTS_FOR_POINTS
              ? t('eventInfo.completedNotice')
              : t('eventInfo.completedNoPoints', { count: MIN_PARTICIPANTS_FOR_POINTS })}
          </div>
        )}

        {awaitingCompletion && (
          <div className="alert alert-notice">
            <FiClock size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            {isOrganizer ? t('eventInfo.startedOrganizer') : t('eventInfo.startedClosed')}
          </div>
        )}

        {canAct && !currentUser && (
          <>
            <Link to="/login" state={{ from: location }} className="btn btn-primary w-full">
              <FiLogIn size={20} aria-hidden="true" />
              {t('eventInfo.loginToJoin')}
            </Link>
            <p className="text-body-sm text-ink-muted text-center">
              {t('eventInfo.noAccount')}{' '}
              <Link to="/register" state={{ from: location }} className="link">
                {t('auth.login.registerFree')}
              </Link>
            </p>
          </>
        )}

        {canAct && currentUser && !isParticipant && (
          <button onClick={onJoin} disabled={joining} className="btn btn-primary w-full">
            {joining ? t('eventInfo.joining') : t('eventInfo.join')}
          </button>
        )}

        {canAct && currentUser && isParticipant && (
          <>
            <div className="flex justify-center pb-1">
              <StatusBadge status={PARTICIPATING_STATUS} icon={FiCheckCircle} />
            </div>
            <button onClick={onLeave} disabled={joining} className="btn btn-secondary w-full">
              {joining ? t('eventInfo.leaving') : t('eventInfo.leave')}
            </button>
          </>
        )}

        {isOrganizer && !event.isCompleted && (
          <>
            {awaitingCompletion && (
              <button onClick={onComplete} disabled={completing} className="btn btn-primary w-full">
                <FiCheckCircle size={20} aria-hidden="true" />
                {completing ? t('eventInfo.completing') : t('eventInfo.complete')}
              </button>
            )}
            {/* Yalnızca etkinliği oluşturan kişi görür; backend de aynı kuralı uygular */}
            <Link to={`/events/${event.eventId}/edit`} className="btn btn-ghost w-full">
              <FiEdit2 size={18} aria-hidden="true" />
              {t('editEvent.title')}
            </Link>
          </>
        )}
      </div>
    </div>
  );
};

export default EventInfo;
