import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiMapPin, FiUsers, FiCheckCircle } from 'react-icons/fi';
import api from '../services/api';
import Map from '../components/Map';
import { EventCardGridSkeleton } from '../components/ui/Skeleton';
import { MAP_DEFAULT_CENTER } from '../utils/constants';

const getParticipantCount = (event) => event.participantCount || event.participants?.length || 0;

// Kapaktaki dekoratif yapraklar
const LeafShape = ({ className }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <path d="M18 46A26.3 26.3 0 0 1 46 18A26.3 26.3 0 0 1 18 46Z" fill="currentColor" />
  </svg>
);

const StatCard = ({ icon: Icon, value, label }) => (
  <div className="flex items-center gap-3 bg-white/10 backdrop-blur-sm rounded-xl px-4 py-3 ring-1 ring-white/20">
    <div className="w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center">
      <Icon size={20} />
    </div>
    <div>
      <div className="text-2xl font-bold leading-tight">{value}</div>
      <div className="text-sm text-brand-100">{label}</div>
    </div>
  </div>
);

const Hero = ({ stats, loading, onExplore, onCreate }) => (
  <section className="relative overflow-hidden bg-gradient-to-br from-brand-800 via-brand-700 to-brand-500 text-white">
    <LeafShape className="absolute -right-16 -top-20 w-96 h-96 text-white/10 rotate-12" />
    <LeafShape className="absolute right-40 bottom-[-6rem] w-64 h-64 text-white/5 -rotate-45" />
    <LeafShape className="absolute -left-20 bottom-0 w-56 h-56 text-white/5 rotate-90" />

    <div className="relative container mx-auto px-4 py-16 md:py-20">
      <div className="max-w-2xl">
        <span className="inline-block text-xs font-semibold tracking-wider uppercase bg-white/15 rounded-full px-3 py-1 mb-4">
          Çevre gönüllüleri platformu
        </span>
        <h1 className="text-4xl md:text-5xl font-extrabold leading-tight">
          Doğa için bir araya gel, <span className="text-brand-200">birlikte yeşert.</span>
        </h1>
        <p className="mt-4 text-lg text-brand-50/90">
          Ağaç dikme, kıyı ve park temizliği gibi etkinlikleri haritada keşfet. Katıldıkça puan ve rozet
          kazan, çevreye katkını görünür kıl.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onExplore}
            className="px-6 py-3 rounded-lg bg-white text-brand-700 font-semibold shadow-lg hover:bg-brand-50 transition-colors"
          >
            Etkinliklere Katıl
          </button>
          <button
            type="button"
            onClick={onCreate}
            className="px-6 py-3 rounded-lg bg-brand-900/30 ring-1 ring-white/40 font-semibold hover:bg-brand-900/50 transition-colors"
          >
            Etkinlik Oluştur
          </button>
        </div>
      </div>

      <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl">
        <StatCard icon={FiMapPin} value={loading ? '–' : stats.activeEvents} label="Aktif etkinlik" />
        <StatCard icon={FiUsers} value={loading ? '–' : stats.volunteers} label="Gönüllü katılımı" />
        <StatCard icon={FiCheckCircle} value={loading ? '–' : stats.completedEvents} label="Tamamlanan etkinlik" />
      </div>
    </div>
  </section>
);

const Home = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const mapSectionRef = useRef(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mapMarkers, setMapMarkers] = useState([]);

  // Etkinlikleri yükle ve harita işaretçilerini oluştur
  useEffect(() => {
    let isMounted = true;

    const fetchEvents = async () => {
      try {
        setLoading(true);
        const response = await api.event.getUpcomingEvents();
        if (!isMounted) return;

        if (response.data && Array.isArray(response.data)) {
          setEvents(response.data);
          setMapMarkers(
            response.data
              .filter((event) => !event.isCompleted && event.latitude && event.longitude)
              .map((event) => ({
                position: [parseFloat(event.latitude), parseFloat(event.longitude)],
                popupContent: event.title || 'İsimsiz Etkinlik',
                eventId: event.eventId,
                event,
              }))
          );
        } else {
          setError('Etkinlik verisi beklenmeyen bir formatta. Lütfen daha sonra tekrar deneyin.');
        }
      } catch (err) {
        if (!isMounted) return;
        setError('Etkinlikler yüklenirken bir hata oluştu. Lütfen daha sonra tekrar deneyin.');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchEvents();
    return () => {
      isMounted = false;
    };
  }, []);

  const stats = {
    activeEvents: events.filter((e) => !e.isCompleted).length,
    completedEvents: events.filter((e) => e.isCompleted).length,
    volunteers: events.reduce((sum, e) => sum + getParticipantCount(e), 0),
  };

  // Footer'daki "Etkinlik Haritası" bağlantısıyla gelindiyse haritaya kaydır
  useEffect(() => {
    if (location.hash === '#etkinlik-haritasi') {
      mapSectionRef.current?.scrollIntoView({ block: 'start' });
    }
  }, [location.hash]);

  const scrollToMap = () => {
    mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCreateFromHero = () => {
    if (!api.auth.isAuthenticated()) {
      navigate('/register');
      return;
    }
    scrollToMap();
    toast('Etkinliğin yapılacağı yeri haritada seçin.', { icon: '📍' });
  };

  const handleCreateEvent = (location) => {
    if (location) {
      navigate('/create-event', { state: { location } });
    }
  };

  return (
    <div>
      <Hero stats={stats} loading={loading} onExplore={scrollToMap} onCreate={handleCreateFromHero} />

      <div className="container mx-auto px-4 py-10">
        <section id="etkinlik-haritasi" ref={mapSectionRef} className="mb-12 scroll-mt-6">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Etkinlik Haritası</h2>
              <p className="text-gray-600 text-sm mt-1">
                Bir etkinliğe tıklayarak ayrıntıları görün ya da boş bir noktaya tıklayarak yeni etkinlik
                oluşturun.
              </p>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-lg overflow-hidden ring-1 ring-gray-200">
            <div className="relative h-[420px] sm:h-[550px] lg:h-[650px]">
              <div className="absolute inset-0">
                <Map
                  center={MAP_DEFAULT_CENTER}
                  zoom={5}
                  markers={mapMarkers}
                  onLocationSelect={() => {}}
                  onCreateEvent={handleCreateEvent}
                />
              </div>
            </div>
            {mapMarkers.length === 0 && !loading && (
              <div className="p-3 bg-yellow-50 border-t border-yellow-100 text-yellow-700 text-sm">
                Şu anda haritada gösterilecek aktif etkinlik bulunmuyor. Yeni bir etkinlik oluşturmak için
                haritaya tıklayabilirsiniz.
              </div>
            )}
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Yaklaşan Etkinlikler</h2>

          {loading ? (
            <EventCardGridSkeleton count={3} />
          ) : error ? (
            <div className="bg-red-100 border border-red-200 text-red-700 px-4 py-3 rounded">{error}</div>
          ) : events.length === 0 ? (
            <div className="bg-gray-100 border border-gray-200 text-gray-700 px-4 py-3 rounded">
              Şu anda planlanmış etkinlik bulunmuyor. Daha sonra tekrar kontrol edin.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((event) => (
                <div
                  key={event.eventId}
                  className="bg-white rounded-lg shadow-md overflow-hidden border border-gray-200 hover:shadow-lg transition-shadow"
                >
                  {event.eventPhoto && (
                    <div className="h-48 overflow-hidden">
                      <img
                        src={event.eventPhoto}
                        alt={event.eventName || event.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="p-4">
                    <h3 className="text-xl font-semibold text-gray-800 mb-2">{event.eventName || event.title}</h3>
                    <p className="text-gray-600 mb-2">{new Date(event.eventDate).toLocaleDateString('tr-TR')}</p>
                    <p className="text-gray-700 mb-3 line-clamp-2">{event.eventDescription || event.description}</p>
                    <p className="text-sm text-gray-500 mb-4">
                      <span className="font-medium">{getParticipantCount(event)}</span> katılımcı
                    </p>
                    <button
                      type="button"
                      className="w-full bg-brand-600 text-white py-2 rounded-md hover:bg-brand-700 transition-colors"
                      aria-label={`${event.eventName || event.title} etkinliğinin detaylarını görüntüle`}
                      onClick={() => navigate(`/events/${event.eventId}`)}
                    >
                      Detayları Gör
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default Home;
