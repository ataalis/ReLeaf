import React, { useState, useEffect } from 'react';
import api from '../services/api';
import Map from '../components/Map';
import { useNavigate } from 'react-router-dom';

const Home = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mapMarkers, setMapMarkers] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(null);

  // Etkinlikleri yükle ve harita işaretleyicileri oluştur
  useEffect(() => {
    let isMounted = true;
    const fetchEvents = async () => {
      try {
        setLoading(true);
        // Tüm etkinlikleri getir
        const response = await api.event.getUpcomingEvents();
        
        if (!isMounted) return;
        
        console.log("Etkinlik verileri:", response.data);
        
        // API yanıtını işle
        if (response.data && Array.isArray(response.data)) {
          setEvents(response.data);
          
          // Etkinliklerden harita işaretleyicileri oluştur
          const markers = response.data
            .filter(event => !event.isCompleted && event.latitude && event.longitude)
            .map(event => ({
              position: [parseFloat(event.latitude), parseFloat(event.longitude)],
              popupContent: event.title || "İsimsiz Etkinlik",
              eventId: event.eventId
            }));
          
          console.log("Oluşturulan harita işaretleyicileri:", markers);
          setMapMarkers(markers);
        } else {
          console.error("API yanıtı beklenmeyen formatta:", response.data);
          setError('Etkinlik verisi beklenmeyen bir formatta. Lütfen daha sonra tekrar deneyin.');
        }
      } catch (err) {
        if (!isMounted) return;
        console.error('Etkinlik yükleme hatası:', err);
        setError('Etkinlikler yüklenirken bir hata oluştu. Lütfen daha sonra tekrar deneyin.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchEvents();
    
    // Component unmount olduğunda cleanup yap
    return () => {
      isMounted = false;
    };
  }, []);

  const handleLocationSelect = (location) => {
    setSelectedLocation(location);
    console.log("Seçilen konum:", location);
  };

  const handleCreateEvent = (location) => {
    // Doğrudan etkinlik oluşturma sayfasına yönlendir ve konum bilgisini state üzerinden aktar
    if (location) {
      navigate('/create-event', { state: { location } });
    }
  };

  const handleEventDetails = (eventId) => {
    navigate(`/events/${eventId}`);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-green-600 mb-6">reLeaf Platformuna Hoş Geldiniz</h1>
      
      <div className="mb-8">
        <p className="text-lg mb-4">
          reLeaf, çevre bilincini artırmak ve topluluk etkinlikleri düzenlemek için tasarlanmış bir platformdur.
          Etkinliklere katılın, puan kazanın ve çevreye katkıda bulunun!
        </p>
      </div>

      <section className="mb-10">
        <h2 className="text-2xl font-semibold text-green-500 mb-4">Etkinlik Haritası</h2>
        <div className="bg-white rounded-lg shadow-lg overflow-hidden border-2 border-green-100">
          <div className="relative h-[600px] md:h-[650px] lg:h-[700px]">
            <div className="absolute inset-0">
              <Map 
                center={[39.1667, 35.6667]} 
                zoom={5} 
                markers={mapMarkers}
                onLocationSelect={handleLocationSelect}
                onCreateEvent={handleCreateEvent}
              />
            </div>
          </div>
          {mapMarkers.length === 0 && !loading && (
            <div className="p-3 bg-yellow-50 border-t border-yellow-100 text-yellow-700 text-sm">
              Şu anda haritada gösterilecek aktif etkinlik bulunmuyor. Yeni bir etkinlik oluşturmak için haritaya tıklayabilirsiniz.
            </div>
          )}
        </div>
      </section>

      <section className="mb-10">
        <h2 className="text-2xl font-semibold text-green-500 mb-4">Yaklaşan Etkinlikler</h2>
        
        {loading ? (
          <div className="flex justify-center items-center h-32">
            <p className="text-gray-500">Etkinlikler yükleniyor...</p>
          </div>
        ) : error ? (
          <div className="bg-red-100 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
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
                  <p className="text-gray-600 mb-2">
                    {new Date(event.eventDate).toLocaleDateString('tr-TR')}
                  </p>
                  <p className="text-gray-700 mb-3 line-clamp-2">{event.eventDescription || event.description}</p>
                  <p className="text-sm text-gray-500 mb-4">
                    <span className="font-medium">{event.participantCount || event.participants?.length || 0}</span> katılımcı
                  </p>
                  <button 
                    className="w-full bg-green-500 text-white py-2 rounded-md hover:bg-green-600 transition-colors"
                    aria-label={`${event.eventName || event.title} etkinliğinin detaylarını görüntüle`}
                    tabIndex="0"
                    onClick={() => handleEventDetails(event.eventId)}
                    onKeyDown={(e) => e.key === 'Enter' && handleEventDetails(event.eventId)}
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
  );
};

export default Home; 