import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiCalendar, FiMapPin, FiUser, FiUsers, FiAward, FiEdit2, FiCheckCircle, FiClock, FiLogIn } from 'react-icons/fi';
import StatusBadge from '../ui/StatusBadge';
import AnimatedNumber from '../ui/AnimatedNumber';
import { formatEventDate, PARTICIPATING_STATUS } from '../../utils/status';
import { isAwaitingCompletion, MIN_PARTICIPANTS_FOR_POINTS } from '../../utils/events';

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
  const location = useLocation();
  // Başlama saati geçince katılma ve ayrılma kapanır; backend de aynı kuralı uygular
  const awaitingCompletion = isAwaitingCompletion(event);
  const canAct = !event.isCompleted && !awaitingCompletion;

  return (
    <div className="card p-5">
      <div className="divide-y divide-line">
        <InfoRow icon={FiCalendar} label="Tarih">
          {formatEventDate(event.eventDate)}
        </InfoRow>
        <InfoRow icon={FiMapPin} label="Konum">
          {event.locationAddress || event.location || 'Belirtilmemiş'}
        </InfoRow>
        <InfoRow icon={FiUser} label="Organizatör">
          {event.creator ? (
            <Link to={`/profile/${event.creator.userId}`} className="link">
              {event.creator.name} {event.creator.surname}
            </Link>
          ) : (
            'Belirtilmemiş'
          )}
        </InfoRow>
        <InfoRow icon={FiUsers} label="Katılım">
          <AnimatedNumber value={participantCount} /> katılımcı
          {event.maxParticipants ? (
            <span className="text-ink-muted">
              {' '}
              / en fazla <span className="tabular-nums">{event.maxParticipants}</span> kişi
            </span>
          ) : null}
        </InfoRow>
        <InfoRow icon={FiAward} label="Katılım puanı">
          <span className="tabular-nums">100</span> puan
        </InfoRow>
      </div>

      <div className="mt-4 space-y-2">
        {event.isCompleted && (
          <div className="alert alert-notice">
            <FiCheckCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            {participantCount >= MIN_PARTICIPANTS_FOR_POINTS
              ? 'Bu etkinlik tamamlandı. Katılımcılar puanlarını aldı.'
              : `Bu etkinlik tamamlandı. En az ${MIN_PARTICIPANTS_FOR_POINTS} katılımcı olmadığı için puan dağıtılmadı.`}
          </div>
        )}

        {awaitingCompletion && (
          <div className="alert alert-notice">
            <FiClock size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            {isOrganizer
              ? 'Etkinliğin başlama saati geçti, katılım kapandı. Etkinlik bitince tamamlayarak puanları dağıtabilirsin.'
              : 'Etkinliğin başlama saati geçti, katılım kapandı.'}
          </div>
        )}

        {canAct && !currentUser && (
          <>
            <Link to="/login" state={{ from: location }} className="btn btn-primary w-full">
              <FiLogIn size={20} aria-hidden="true" />
              Katılmak için giriş yap
            </Link>
            <p className="text-body-sm text-ink-muted text-center">
              Hesabın yok mu?{' '}
              <Link to="/register" state={{ from: location }} className="link">
                Ücretsiz kayıt ol
              </Link>
            </p>
          </>
        )}

        {canAct && currentUser && !isParticipant && (
          <button onClick={onJoin} disabled={joining} className="btn btn-primary w-full">
            {joining ? 'Katılınıyor…' : 'Etkinliğe katıl'}
          </button>
        )}

        {canAct && currentUser && isParticipant && (
          <>
            <div className="flex justify-center pb-1">
              <StatusBadge status={PARTICIPATING_STATUS} icon={FiCheckCircle} />
            </div>
            <button onClick={onLeave} disabled={joining} className="btn btn-secondary w-full">
              {joining ? 'Ayrılınıyor…' : 'Etkinlikten ayrıl'}
            </button>
          </>
        )}

        {isOrganizer && !event.isCompleted && (
          <>
            {awaitingCompletion && (
              <button onClick={onComplete} disabled={completing} className="btn btn-primary w-full">
                <FiCheckCircle size={20} aria-hidden="true" />
                {completing ? 'Tamamlanıyor…' : 'Etkinliği tamamla ve puanları dağıt'}
              </button>
            )}
            {/* Yalnızca etkinliği oluşturan kişi görür; backend de aynı kuralı uygular */}
            <Link to={`/events/${event.eventId}/edit`} className="btn btn-ghost w-full">
              <FiEdit2 size={18} aria-hidden="true" />
              Etkinliği düzenle
            </Link>
          </>
        )}
      </div>
    </div>
  );
};

export default EventInfo;
