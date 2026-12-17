import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { FiArrowLeft, FiAlertCircle } from 'react-icons/fi';
import { toast } from 'react-hot-toast';
import leafBurst from '../utils/leafBurst';
import api from '../services/api';
import { MAP_DEFAULT_CENTER } from '../utils/constants';
import { resolveMediaUrl } from '../utils/media';
import { EventDetailsSkeleton } from '../components/ui/Skeleton';
import { getApiErrorMessage } from '../components/event/EventForm';
import Lightbox from '../components/event/Lightbox';
import EventCoverGallery from '../components/event/EventCoverGallery';
import EventInfo from '../components/event/EventInfo';
import EventLocationMap from '../components/event/EventLocationMap';
import EventMediaUpload from '../components/event/EventMediaUpload';
import EventPhotoGrid from '../components/event/EventPhotoGrid';
import EventParticipants from '../components/event/EventParticipants';
import EventTypeTag from '../components/ui/EventTypeTag';
import StatusBadge from '../components/ui/StatusBadge';
import { getEventStatus } from '../utils/status';

const NoticeWithHomeLink = ({ tone = 'danger', children }) => (
  <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
    <div className={`alert alert-${tone}`}>
      <FiAlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
      {children}
    </div>
    <div className="mt-4">
      <Link to="/" className="btn btn-ghost -ml-3">
        <FiArrowLeft size={18} aria-hidden="true" />
        Ana sayfaya dön
      </Link>
    </div>
  </div>
);

const EventDetails = () => {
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
  const [galleryImages, setGalleryImages] = useState([]);
  const [activeImage, setActiveImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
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
          setGalleryImages((mediaResponse.data || []).map((item) => resolveMediaUrl(item.filePath)));
        } catch {
          // Medya alınamazsa varsayılan görsel gösterilir
        }

        if (currentUser && response.data) {
          setIsOrganizer(currentUser.userId === response.data.createdBy);
        }
        if (currentUser && response.data.participants) {
          setIsParticipant(response.data.participants.some((p) => p.userId === currentUser.userId));
        }

        setLoadingParticipants(true);
        fetchParticipants().finally(() => setLoadingParticipants(false));
      } catch {
        setError('Etkinlik detayları yüklenirken bir hata oluştu.');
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
      toast.success('Etkinliğe başarıyla katıldınız! Profil sayfanızda görüntülenecektir.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Etkinliğe katılırken bir hata oluştu. Lütfen daha sonra tekrar deneyin.'));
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

      toast.success('Etkinlikten ayrıldınız. Etkinlik artık profil sayfanızda görüntülenmeyecektir.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Etkinlikten ayrılırken bir hata oluştu. Lütfen daha sonra tekrar deneyin.'));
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
      toast.success(result.data?.message || 'Etkinlik tamamlandı.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Etkinlik tamamlanırken bir hata oluştu.'));
    } finally {
      setCompleting(false);
    }
  };

  const openLightbox = (index) => {
    setActiveImage(index);
    setLightboxOpen(true);
  };

  if (loading) {
    return <EventDetailsSkeleton />;
  }

  if (error) {
    return <NoticeWithHomeLink>{error}</NoticeWithHomeLink>;
  }

  if (!event) {
    return (
      <NoticeWithHomeLink tone="warning">
        Etkinlik bulunamadı. Bağlantı hatalı olabilir ya da etkinlik silinmiş olabilir.
      </NoticeWithHomeLink>
    );
  }

  const title = event.eventName || event.title;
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

          <section className="card p-5">
            <h2 className="text-title-md text-ink mb-3">Etkinlik açıklaması</h2>
            <p className="text-body text-ink whitespace-pre-line max-w-prose">
              {event.eventDescription || event.description || 'Açıklama eklenmemiş.'}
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
              onImageAdded={(url) => setGalleryImages((prev) => [...prev, url])}
            />
          )}

          <EventPhotoGrid images={galleryImages} onOpen={openLightbox} />

          <EventParticipants participants={participants} loading={loadingParticipants} />
        </div>
      </div>

      <Lightbox
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        images={galleryImages}
        currentIndex={activeImage}
      />
    </div>
  );
};

export default EventDetails;
