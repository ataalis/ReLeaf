import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { FiArrowLeft, FiAlertCircle } from 'react-icons/fi';
import { toast } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import leafBurst from '../utils/leafBurst';
import api from '../services/api';
import { MAP_DEFAULT_CENTER } from '../utils/constants';
import { afterPhotosAllowed, getShowcasePair, toEventPhotos } from '../utils/beforeAfter';
import { EventDetailsSkeleton } from '../components/ui/Skeleton';
import { getApiErrorMessage } from '../components/event/EventForm';
import Lightbox from '../components/event/Lightbox';
import EventCoverGallery from '../components/event/EventCoverGallery';
import EventInfo from '../components/event/EventInfo';
import EventLocationMap from '../components/event/EventLocationMap';
import EventMediaUpload from '../components/event/EventMediaUpload';
import EventPhotoGrid from '../components/event/EventPhotoGrid';
import BeforeAfterSection from '../components/event/BeforeAfterSection';
import EventParticipants from '../components/event/EventParticipants';
import EventTypeTag from '../components/ui/EventTypeTag';
import StatusBadge from '../components/ui/StatusBadge';
import { getEventStatus } from '../utils/status';
import { getMyOrganizations } from '../utils/organizations';

const NoticeWithHomeLink = ({ tone = 'danger', children }) => {
  const { t } = useTranslation();
  return (
  <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
    <div className={`alert alert-${tone}`}>
      <FiAlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
      {children}
    </div>
    <div className="mt-4">
      <Link to="/" className="btn btn-ghost -ml-3">
        <FiArrowLeft size={18} aria-hidden="true" />
        {t('auth.backHome')}
      </Link>
    </div>
  </div>
  );
};

const EventDetails = () => {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const currentUser = api.auth.getCurrentUser();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [joining, setJoining] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [isParticipant, setIsParticipant] = useState(false);
  const [isOrganizer, setIsOrganizer] = useState(false);
  const [mapPosition, setMapPosition] = useState(MAP_DEFAULT_CENTER);
  // Etkinlik fotoğrafları: { mediaId, url, phase: before|after|general, userId }
  const [photos, setPhotos] = useState([]);
  const [activeImage, setActiveImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxImages, setLightboxImages] = useState([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const galleryImages = photos.map((p) => p.url);
  const [participants, setParticipants] = useState([]);
  const [loadingParticipants, setLoadingParticipants] = useState(false);

  const fetchParticipants = async () => {
    try {
      const response = await api.event.getEventParticipants(id);
      setParticipants(response.data || []);
    } catch {
      // Katılımcı listesi alınamazsa mevcut liste (ilk açılışta boş) görünür
    }
  };

  useEffect(() => {
    const fetchEventDetails = async () => {
      try {
        setLoading(true);
        const response = await api.event.getEventById(id);
        setEvent(response.data);

        if (response.data.latitude && response.data.longitude) {
          setMapPosition([response.data.latitude, response.data.longitude]);
        }

        try {
          const mediaResponse = await api.event.getEventMedia(id);
          setPhotos(toEventPhotos(mediaResponse.data));
        } catch {
          // Medya alınamazsa varsayılan görsel gösterilir
        }

        if (currentUser && response.data) {
          // Etkinliği açan kişi ya da etkinliğin kuruluşunun yöneticileri etkinliği yönetir
          let manages = currentUser.userId === response.data.createdBy;
          if (!manages && response.data.organizationId != null) {
            const myOrgs = await getMyOrganizations();
            manages = myOrgs.some((o) => o.organizationId === response.data.organizationId);
          }
          setIsOrganizer(manages);
        }
        if (currentUser && response.data.participants) {
          setIsParticipant(response.data.participants.some((p) => p.userId === currentUser.userId));
        }

        setLoadingParticipants(true);
        fetchParticipants().finally(() => setLoadingParticipants(false));
      } catch {
        setError('eventDetails.loadFailed');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchEventDetails();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleJoinEvent = async (e) => {
    // Kutlama efekti butonun ortasından çıksın diye konumu istekten önce al
    const burstOrigin = e?.currentTarget?.getBoundingClientRect?.();
    if (!currentUser) {
      navigate('/login', { state: { from: location } });
      return;
    }

    try {
      setJoining(true);
      await api.event.joinEvent(id);
      setIsParticipant(true);

      const [updatedEvent] = await Promise.all([api.event.getEventById(id), fetchParticipants()]);
      setEvent(updatedEvent.data);

      // Katılınan etkinliği profil sayfasında gösterilmek üzere tarayıcıda sakla
      api.localStorage.addUserEvent(currentUser.userId, {
        eventId: updatedEvent.data.eventId,
        eventName: updatedEvent.data.eventName || updatedEvent.data.title,
        eventDate: updatedEvent.data.eventDate,
        coverImage: updatedEvent.data.coverImage || (galleryImages.length > 0 ? galleryImages[0] : null),
        location: updatedEvent.data.locationAddress || updatedEvent.data.location,
        isParticipant: true,
        joinDate: new Date().toISOString(),
      });

      leafBurst(burstOrigin);
      toast.success(t('eventDetails.joined'));
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'eventDetails.joinFailed'));
    } finally {
      setJoining(false);
    }
  };

  const handleLeaveEvent = async () => {
    if (!currentUser) {
      navigate('/login', { state: { from: location } });
      return;
    }

    try {
      setJoining(true);
      await api.event.leaveEvent(id);
      setIsParticipant(false);

      const [updatedEvent] = await Promise.all([api.event.getEventById(id), fetchParticipants()]);
      setEvent(updatedEvent.data);

      api.localStorage.removeUserEvent(currentUser.userId, parseInt(id, 10));

      toast.success(t('eventDetails.left'));
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'eventDetails.leaveFailed'));
    } finally {
      setJoining(false);
    }
  };

  const handleCompleteEvent = async () => {
    try {
      setCompleting(true);
      const result = await api.event.completeEvent(id);
      const response = await api.event.getEventById(id);
      setEvent(response.data);
      // Backend mesajı (ör. puan dağıtılmadıysa nedeni) şimdilik yalnızca Türkçe
      const serverMessage = i18n.resolvedLanguage === 'tr' ? result.data?.message : null;
      toast.success(serverMessage || t('eventDetails.completed'));
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'eventDetails.completeFailed'));
    } finally {
      setCompleting(false);
    }
  };

  // Galeriden açılan fotoğraf, o an seçili sekmedeki fotoğraflar arasında gezilir
  const openLightbox = (list, index) => {
    setLightboxImages(list.map((p) => p.url));
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  const handleChangePhase = async (photo, phase) => {
    if (phase === photo.phase) return;
    try {
      await api.event.updateMediaPhase(id, photo.mediaId, phase);
      setPhotos((prev) => prev.map((p) => (p.mediaId === photo.mediaId ? { ...p, phase } : p)));
      // Türü değişen fotoğraf vitrindeyse backend onu vitrinden çıkarır; burada da aynısı yapılır
      setEvent((prev) => ({
        ...prev,
        showcaseBeforeMediaId: prev.showcaseBeforeMediaId === photo.mediaId && phase !== 'before' ? null : prev.showcaseBeforeMediaId,
        showcaseAfterMediaId: prev.showcaseAfterMediaId === photo.mediaId && phase !== 'after' ? null : prev.showcaseAfterMediaId,
      }));
      toast.success(t('beforeAfter.phaseUpdated'));
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'beforeAfter.phaseFailed'));
    }
  };

  const handleSetShowcase = async (photo) => {
    const pair = getShowcasePair(event, photos);
    const beforeId = photo.phase === 'before' ? photo.mediaId : pair.before?.mediaId ?? null;
    const afterId = photo.phase === 'after' ? photo.mediaId : pair.after?.mediaId ?? null;
    try {
      await api.event.updateShowcase(id, beforeId, afterId);
      setEvent((prev) => ({ ...prev, showcaseBeforeMediaId: beforeId, showcaseAfterMediaId: afterId }));
      toast.success(t('beforeAfter.showcaseUpdated'));
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'beforeAfter.showcaseFailed'));
    }
  };

  if (loading) {
    return <EventDetailsSkeleton />;
  }

  if (error) {
    return <NoticeWithHomeLink>{t(error)}</NoticeWithHomeLink>;
  }

  if (!event) {
    return (
      <NoticeWithHomeLink tone="warning">
        {t('eventDetails.notFound')}
      </NoticeWithHomeLink>
    );
  }

  const title = event.eventName || event.title;
  const showcasePair = getShowcasePair(event, photos);
  const canAfter = afterPhotosAllowed(event);
  const participantCount = participants.length || event.participantCount || event.participants?.length || 0;

  return (
    <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
      <header className="mb-6">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <EventTypeTag type={event.eventType} />
          <StatusBadge status={getEventStatus(event)} />
        </div>
        <h1 className="text-title-md md:text-title-lg text-ink">{title}</h1>
      </header>

      {/* Masaüstü: solda fotoğraf ve açıklama, sağda bilgi kartı ve harita.
          Mobil: aynı sırayla alt alta (fotoğraf, açıklama, bilgi kartı, harita, galeri). */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_1fr] gap-6 items-start">
        <div className="space-y-6 min-w-0 lg:col-start-1 lg:row-start-1">
          <div className="card overflow-hidden">
            <EventCoverGallery
              images={galleryImages}
              activeIndex={activeImage}
              onSelect={setActiveImage}
              title={title}
            />
          </div>

          <BeforeAfterSection pair={showcasePair} canUpload={isOrganizer || isParticipant} />

          <section className="card p-5">
            <h2 className="text-title-md text-ink mb-3">{t('eventForm.description')}</h2>
            <p className="text-body text-ink whitespace-pre-line max-w-prose">
              {event.eventDescription || event.description || t('eventDetails.noDescription')}
            </p>
          </section>
        </div>

        <aside className="space-y-6 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:sticky lg:top-20">
          <EventInfo
            event={event}
            currentUser={currentUser}
            isParticipant={isParticipant}
            isOrganizer={isOrganizer}
            joining={joining}
            completing={completing}
            participantCount={participantCount}
            onJoin={handleJoinEvent}
            onLeave={handleLeaveEvent}
            onComplete={handleCompleteEvent}
          />
          <EventLocationMap position={mapPosition} title={title} address={event.locationAddress || event.location} />
        </aside>

        <div className="space-y-6 min-w-0 lg:col-start-1 lg:row-start-2">
          {(isOrganizer || isParticipant) && (
            <EventMediaUpload
              eventId={id}
              userId={currentUser?.userId}
              afterAllowed={canAfter}
              onImageAdded={(photo) => setPhotos((prev) => [...prev, photo])}
            />
          )}

          <EventPhotoGrid
            photos={photos}
            onOpen={openLightbox}
            canManage={isOrganizer}
            afterAllowed={canAfter}
            showcase={showcasePair}
            onChangePhase={handleChangePhase}
            onSetShowcase={handleSetShowcase}
          />

          <EventParticipants participants={participants} loading={loadingParticipants} />
        </div>
      </div>

      <Lightbox
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        images={lightboxImages}
        currentIndex={lightboxIndex}
      />
    </div>
  );
};

export default EventDetails;
