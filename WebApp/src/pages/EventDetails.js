import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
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

const NoticeWithHomeLink = ({ className, children }) => (
  <div className="container mx-auto px-4 py-8">
    <div className={`border px-4 py-3 rounded ${className}`}>{children}</div>
    <div className="mt-4">
      <Link to="/" className="text-brand-600 hover:text-brand-700">
        Ana sayfaya dön
      </Link>
    </div>
  </div>
);

const EventDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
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

  useEffect(() => {
    const fetchParticipants = async () => {
      try {
        setLoadingParticipants(true);
        const response = await api.event.getEventParticipants(id);
        setParticipants(response.data || []);
      } catch {
        // Katılımcı listesi alınamazsa bölüm boş görünür
      } finally {
        setLoadingParticipants(false);
      }
    };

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

        fetchParticipants();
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

  const handleJoinEvent = async () => {
    if (!currentUser) {
      navigate('/login');
      return;
    }

    try {
      setJoining(true);
      await api.event.joinEvent(id);
      setIsParticipant(true);

      const updatedEvent = await api.event.getEventById(id);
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

      toast.success('Etkinliğe başarıyla katıldınız! Profil sayfanızda görüntülenecektir.');
    } catch {
      toast.error('Etkinliğe katılırken bir hata oluştu. Lütfen daha sonra tekrar deneyin.');
    } finally {
      setJoining(false);
    }
  };

  const handleLeaveEvent = async () => {
    if (!currentUser) {
      navigate('/login');
      return;
    }

    try {
      setJoining(true);
      await api.event.leaveEvent(id);
      setIsParticipant(false);

      const updatedEvent = await api.event.getEventById(id);
      setEvent(updatedEvent.data);

      api.localStorage.removeUserEvent(currentUser.userId, parseInt(id, 10));

      toast.success('Etkinlikten ayrıldınız. Etkinlik artık profil sayfanızda görüntülenmeyecektir.');
    } catch {
      toast.error('Etkinlikten ayrılırken bir hata oluştu. Lütfen daha sonra tekrar deneyin.');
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
    return <NoticeWithHomeLink className="bg-red-100 border-red-400 text-red-700">{error}</NoticeWithHomeLink>;
  }

  if (!event) {
    return (
      <NoticeWithHomeLink className="bg-yellow-100 border-yellow-400 text-yellow-700">
        Etkinlik bulunamadı.
      </NoticeWithHomeLink>
    );
  }

  const title = event.eventName || event.title;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="bg-white shadow-lg rounded-lg overflow-hidden mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
          <EventCoverGallery
            images={galleryImages}
            activeIndex={activeImage}
            onSelect={setActiveImage}
            title={event.eventName}
          />
          <EventInfo
            event={event}
            currentUser={currentUser}
            isParticipant={isParticipant}
            isOrganizer={isOrganizer}
            joining={joining}
            completing={completing}
            onJoin={handleJoinEvent}
            onLeave={handleLeaveEvent}
            onComplete={handleCompleteEvent}
          />
        </div>

        <div className="p-6 border-t border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Etkinlik Açıklaması</h2>
          <div className="prose max-w-none text-gray-700">
            <p>{event.eventDescription || event.description}</p>
          </div>
        </div>

        <EventLocationMap position={mapPosition} title={title} address={event.locationAddress || event.location} />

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
