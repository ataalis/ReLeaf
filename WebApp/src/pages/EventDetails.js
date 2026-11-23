import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { FiMapPin, FiCalendar, FiUsers, FiImage } from 'react-icons/fi';
import MediaUpload from '../components/MediaUpload';
import { toast } from 'react-hot-toast';

// Leaflet varsayılan ikon sorunu için çözüm
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png')
});

// Etkinlik ikonu
const eventIcon = new L.Icon({
  iconUrl: '/assets/images/map-marker-green.png', // Harici URL yerine yerelde barındırılan dosya
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -40]
});

// Marker için özel bir div ikonu oluşturuyoruz - daha belirgin ve noktasal
const markerIcon = L.divIcon({
  html: `
    <div style="position: relative;">
      <div style="background-color: #10B981; width: 22px; height: 22px; border-radius: 50%; box-shadow: 0 0 0 5px rgba(16, 185, 129, 0.3), 0 0 0 8px rgba(16, 185, 129, 0.1); position: relative;">
        <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 12px; height: 12px; background-color: white; border-radius: 50%;"></div>
      </div>
      <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 40px; height: 40px; background-color: rgba(16, 185, 129, 0.3); border-radius: 50%; z-index: -1; animation: pulse 2s infinite;"></div>
    </div>
    <style>
      @keyframes pulse {
        0% {
          transform: translate(-50%, -50%) scale(0.5);
          opacity: 1;
        }
        100% {
          transform: translate(-50%, -50%) scale(1.5);
          opacity: 0;
        }
      }
    </style>
  `,
  className: "custom-pin",
  iconSize: [40, 40],
  iconAnchor: [20, 20],
  popupAnchor: [0, -25]
});

// Lightbox bileşeni
const Lightbox = ({ isOpen, onClose, images, currentIndex }) => {
  const [index, setIndex] = useState(currentIndex);
  
  if (!isOpen) return null;
  
  const handlePrev = () => {
    setIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };
  
  const handleNext = () => {
    setIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };
  
  return (
    <div className="fixed inset-0 z-[9999] bg-black bg-opacity-95 flex items-center justify-center" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}>
      <button 
        className="absolute top-4 right-4 text-white text-4xl hover:text-gray-300"
        onClick={onClose}
      >
        &times;
      </button>
      
      <button 
        className="absolute left-4 text-white text-4xl hover:text-gray-300"
        onClick={handlePrev}
      >
        &#8249;
      </button>
      
      <div className="max-w-5xl max-h-screen p-4">
        <img
          src={images[index]}
          alt={`Etkinlik görseli ${index + 1}`}
          className="max-h-[85vh] max-w-full object-contain"
          onError={(e) => {
            console.error('Lightbox görsel yüklenemedi:', images[index]);
            e.target.src = '/assets/images/default-event.jpg';
          }}
        />
      </div>
      
      <button 
        className="absolute right-4 text-white text-4xl hover:text-gray-300"
        onClick={handleNext}
      >
        &#8250;
      </button>
      
      <div className="absolute bottom-8 text-white text-sm bg-black bg-opacity-50 px-4 py-2 rounded-full">
        {index + 1} / {images.length}
      </div>
    </div>
  );
};

const EventDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [joining, setJoining] = useState(false);
  const [isParticipant, setIsParticipant] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [mapPosition, setMapPosition] = useState([39.1667, 35.6667]);
  const currentUser = api.auth.getCurrentUser();
  const [galleryImages, setGalleryImages] = useState([]);
  const [isCurrentUserOrganizer, setIsCurrentUserOrganizer] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [showMediaUpload, setShowMediaUpload] = useState(false);
  const [loadingParticipants, setLoadingParticipants] = useState(false);
  const [completing, setCompleting] = useState(false);

  useEffect(() => {
    const fetchEventDetails = async () => {
      try {
        setLoading(true);
        const response = await api.event.getEventById(id);
        setEvent(response.data);
        
        // Etkinliğin lokasyonunu ayarla
        if (response.data.latitude && response.data.longitude) {
          setMapPosition([response.data.latitude, response.data.longitude]);
        }
        
        // Etkinliğin medya dosyalarını yükle
        try {
          const mediaResponse = await api.event.getEventMedia(id);
          const mediaList = mediaResponse.data || [];
          
          // Backend'den gelen dosya yollarını tam URL'ye dönüştür
          const baseUrl = 'http://localhost:5000';
          const mediaUrls = mediaList.map(item => {
            // Eğer dosya yolu zaten http ile başlıyorsa doğrudan kullan, değilse baseUrl ekle
            return item.filePath?.startsWith('http') ? item.filePath : `${baseUrl}${item.filePath}`;
          });
          
          console.log('Yüklenen medya listesi:', mediaUrls);
          setGalleryImages(mediaUrls);
        } catch (mediaError) {
          console.error('Etkinlik medyaları yüklenirken hata:', mediaError);
        }
        
        // Kullanıcının etkinlik organizatörü olup olmadığını kontrol et
        if (currentUser && response.data) {
          console.log('Debug - CurrentUser:', currentUser);
          console.log('Debug - Event Creator:', response.data.createdBy);
          setIsCurrentUserOrganizer(currentUser.userId === response.data.createdBy);
        }
        
        // Kullanıcının etkinliğe katılıp katılmadığını kontrol et
        if (currentUser && response.data.participants) {
          setIsParticipant(response.data.participants.some(p => p.userId === currentUser.userId));
        }
        
        // Katılımcıları ayrıca getir (daha detaylı bilgilerle)
        fetchParticipants();
        
      } catch (error) {
        console.error('Etkinlik detayları yüklenirken hata:', error);
        setError('Etkinlik detayları yüklenirken bir hata oluştu.');
      } finally {
        setLoading(false);
      }
    };
    
    const fetchParticipants = async () => {
      try {
        setLoadingParticipants(true);
        const participantsResponse = await api.event.getEventParticipants(id);
        setParticipants(participantsResponse.data || []);
      } catch (error) {
        console.error('Katılımcılar yüklenirken hata:', error);
        // Eğer detaylı katılımcı listesi alınamazsa, etkinlik verisi içindeki katılımcıları kullan
        if (event && event.participants) {
          setParticipants(event.participants);
        }
      } finally {
        setLoadingParticipants(false);
      }
    };
    
    if (id) {
      fetchEventDetails();
    }
  }, [id]);

  const handleJoinEvent = async () => {
    if (!currentUser) {
      navigate('/login');
      return;
    }

    try {
      setJoining(true);
      // API ile katılım işlemi - artık kullanıcı ID'sine ihtiyaç yok, token içinden alınacak
      await api.event.joinEvent(id);
      setIsParticipant(true);
      
      // Etkinlik bilgilerini tekrar yükle
      const updatedEvent = await api.event.getEventById(id);
      setEvent(updatedEvent.data);
      
      // Kullanıcı profil sayfasına yönlendirme veya profil etkinliklerini güncelleme
      console.log('Etkinliğe katılım başarılı, kullanıcı etkinlikleri güncelleniyor...');
      
      // Kullanıcının katıldığı etkinlikler listesini yerel depolamada güncelleyelim
      const userId = currentUser.userId;
      
      // Mevcut etkinlik bilgilerini profil sayfasında gösterilebilecek formata dönüştürelim
      const eventForProfile = {
        eventId: updatedEvent.data.eventId,
        eventName: updatedEvent.data.eventName || updatedEvent.data.title,
        eventDate: updatedEvent.data.eventDate,
        coverImage: updatedEvent.data.coverImage || (galleryImages.length > 0 ? galleryImages[0] : null),
        location: updatedEvent.data.locationAddress || updatedEvent.data.location,
        isParticipant: true,
        joinDate: new Date().toISOString()
      };
      
      // LocalStorageService ile etkinliği ekle
      api.localStorage.addUserEvent(userId, eventForProfile);
      console.log('Etkinlik kullanıcı profiline eklendi:', eventForProfile);
      
      toast.success('Etkinliğe başarıyla katıldınız! Profil sayfanızda görüntülenecektir.');
      
      // İsteğe bağlı: Kullanıcıyı profil sayfasına yönlendirebiliriz
      // navigate(`/profile/${userId}`);
    } catch (err) {
      console.error('Etkinliğe katılma hatası:', err);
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
      // API ile ayrılma işlemi - artık kullanıcı ID'sine ihtiyaç yok, token içinden alınacak
      await api.event.leaveEvent(id);
      setIsParticipant(false);
      
      // Etkinlik bilgilerini tekrar yükle
      const updatedEvent = await api.event.getEventById(id);
      setEvent(updatedEvent.data);
      
      // Kullanıcının localStorage'daki etkinlikler listesini güncelle
      console.log('Etkinlikten ayrılma başarılı, kullanıcı etkinlikleri güncelleniyor...');
      
      const userId = currentUser.userId;
      
      // LocalStorageService ile etkinliği sil
      api.localStorage.removeUserEvent(userId, parseInt(id));
      console.log('Etkinlik kullanıcı profilinden kaldırıldı. Etkinlik ID:', id);
      
      toast.success('Etkinlikten ayrıldınız. Etkinlik artık profil sayfanızda görüntülenmeyecektir.');
    } catch (err) {
      console.error('Etkinlikten ayrılma hatası:', err);
      toast.error('Etkinlikten ayrılırken bir hata oluştu. Lütfen daha sonra tekrar deneyin.');
    } finally {
      setJoining(false);
    }
  };

  const handleCompleteEvent = async () => {
    try {
      setCompleting(true);
      await api.event.completeEvent(id);
      
      // Etkinliği yeniden yükle
      const response = await api.event.getEventById(id);
      setEvent(response.data);
      
      toast.success('Etkinlik başarıyla tamamlandı ve katılımcılara puanları dağıtıldı!');
    } catch (error) {
      console.error('Etkinlik tamamlanırken hata:', error);
      toast.error('Etkinlik tamamlanırken bir hata oluştu.');
    } finally {
      setCompleting(false);
    }
  };

  // Etkinlik türüne göre etiket rengi
  const getEventTypeTagColor = (type) => {
    switch (type) {
      case 'temizlik':
        return 'bg-blue-100 text-blue-800';
      case 'agaclandirma':
        return 'bg-green-100 text-green-800';
      case 'egitim':
        return 'bg-purple-100 text-purple-800';
      case 'geridonusum':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Etkinlik türünü Türkçe olarak göster
  const getEventTypeText = (type) => {
    switch (type) {
      case 'temizlik':
        return 'Çevre Temizliği';
      case 'agaclandirma':
        return 'Ağaçlandırma';
      case 'egitim':
        return 'Çevre Eğitimi';
      case 'geridonusum':
        return 'Geri Dönüşüm';
      default:
        return 'Diğer';
    }
  };

  // Medya yükleme bölümünü ekleyelim
  const renderMediaUploadSection = () => {
    if (!isCurrentUserOrganizer && !isParticipant) {
      return null;
    }

    return (
      <div className="mt-6 p-4 border rounded-lg">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-800 flex items-center">
            <FiImage className="mr-2" /> Medya Yükle
          </h3>
          {!showMediaUpload && (
            <button
              onClick={() => setShowMediaUpload(true)}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 text-sm"
            >
              Fotoğraf Yükle
            </button>
          )}
        </div>
        
        {showMediaUpload && (
          <div className="mb-4">
            <MediaUpload 
              userId={currentUser?.userId}
              onUploadSuccess={(media) => {
                // Yeni medyayı etkinliğe ekle
                api.event.addMediaToEvent(id, media.mediaId)
                  .then(() => {
                    // Medya listesini güncelle
                    console.log('Eklenecek medya dosya yolu:', media.filePath);
                    setGalleryImages(prev => [...prev, media.filePath]);
                    toast.success('Fotoğraf başarıyla yüklendi');
                    setShowMediaUpload(false);
                  })
                  .catch(error => {
                    console.error('Medya etkinliğe eklenirken hata:', error);
                    toast.error('Fotoğraf yüklendi ancak etkinliğe eklenirken hata oluştu');
                  });
              }}
              onUploadError={(error) => {
                toast.error('Fotoğraf yüklenirken bir hata oluştu');
                console.error('Fotoğraf yükleme hatası:', error);
              }}
            />
            <div className="mt-2">
              <button
                type="button"
                onClick={() => setShowMediaUpload(false)}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                İptal
              </button>
            </div>
          </div>
        )}
        
        <p className="text-sm text-gray-500">
          Etkinlik ile ilgili fotoğrafları buradan yükleyebilirsiniz. Yüklenen fotoğraflar etkinlik galerisinde görüntülenecektir.
        </p>
      </div>
    );
  };

  // Lightbox fonksiyonları
  const openLightbox = (index) => {
    setActiveImage(index);
    setLightboxOpen(true);
  };

  const closeLightbox = () => {
    setLightboxOpen(false);
  };

  // Katılımcılar bölümü için bileşen
  const renderParticipants = () => {
    if (loadingParticipants) {
      return <p className="text-gray-500">Katılımcılar yükleniyor...</p>;
    }
    
    if (!participants || participants.length === 0) {
      return <p className="text-gray-500">Henüz katılımcı bulunmuyor.</p>;
    }
    
    return (
      <div>
        <div className="mb-4 flex items-center">
          <div className="w-8 h-8 bg-green-100 text-green-800 rounded-full flex items-center justify-center mr-2">
            <FiUsers size={18} />
          </div>
          <span className="text-gray-700">
            Toplam <span className="font-semibold">{participants.length}</span> katılımcı
          </span>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
          {participants.map((participant, index) => (
            <Link 
              key={index} 
              to={`/profile/${participant.userId || participant.id || participant.participantId}`}
              className="flex flex-col items-center p-3 bg-white rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition-all cursor-pointer"
            >
              <div className="w-16 h-16 rounded-full bg-green-50 overflow-hidden mb-2 border-2 border-green-100">
                {participant.profileImage ? (
                  <img
                    src={participant.profileImage.startsWith('http') 
                      ? participant.profileImage 
                      : `http://localhost:5000${participant.profileImage}`}
                    alt={participant.name || 'Kullanıcı'}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      console.error('Katılımcı fotoğrafı yüklenemedi:', participant.profileImage);
                      e.target.src = '/assets/images/default-user.png';
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-green-100 text-green-800 text-lg font-bold">
                    {(participant.name || participant.userName || "?").charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="text-center">
                <div className="font-medium text-gray-800 text-sm">
                  {participant.name || participant.userName || "İsimsiz Kullanıcı"}
                </div>
                {participant.joinDate && (
                  <div className="text-xs text-gray-500 mt-1">
                    {new Date(participant.joinDate).toLocaleDateString('tr-TR')} tarihinde katıldı
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-16 flex justify-center">
        <p className="text-gray-500">Etkinlik detayları yükleniyor...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
        <div className="mt-4">
          <Link to="/" className="text-green-600 hover:text-green-700">
            Ana sayfaya dön
          </Link>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
          Etkinlik bulunamadı.
        </div>
        <div className="mt-4">
          <Link to="/" className="text-green-600 hover:text-green-700">
            Ana sayfaya dön
          </Link>
        </div>
      </div>
    );
  }

  // Etkinlik tarihini formatlama
  const eventDate = new Date(event.eventDate);
  const formattedDate = eventDate.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  
  // Etkinlik saatini formatlama
  const formattedTime = eventDate.toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="bg-white shadow-lg rounded-lg overflow-hidden mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
          {/* Ana Görsel ve Galeri */}
          <div className="relative h-[400px] md:h-auto">
            <img 
              src={galleryImages[activeImage] || '/assets/images/default-event.jpg'} 
              alt={event.eventName} 
              className="w-full h-full object-cover"
              onError={(e) => {
                console.error('Ana görsel yüklenirken hata: ', galleryImages[activeImage]);
                e.target.src = '/assets/images/default-event.jpg';
              }}
            />
            
            {/* Galeri Miniature'ler */}
            {galleryImages.length > 0 && (
              <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 p-2 flex space-x-2 overflow-x-auto">
                {galleryImages.map((img, index) => (
                  <button 
                    key={index}
                    onClick={() => setActiveImage(index)} 
                    className={`h-16 w-24 flex-shrink-0 overflow-hidden border-2 ${index === activeImage ? 'border-green-500' : 'border-transparent'}`}
                  >
                    <img 
                      src={img} 
                      alt={`Etkinlik görseli ${index + 1}`} 
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        console.error('Resim yüklenirken hata:', img);
                        e.target.src = '/assets/images/default-event.jpg';
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
          
          {/* Etkinlik Detayları */}
          <div className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-3xl font-bold mb-2">{event.eventName || event.title}</h1>
                <div className="flex items-center space-x-4 mb-4">
                  <span className={`inline-block px-3 py-1 text-sm rounded-full ${getEventTypeTagColor(event.eventType)}`}>
                    {getEventTypeText(event.eventType)}
                  </span>
                  {event.maxParticipants && (
                    <span className="inline-block px-3 py-1 bg-gray-100 text-gray-800 text-sm rounded-full">
                      Maks. {event.maxParticipants} Kişi
                    </span>
                  )}
                </div>
                <div className="flex items-center space-x-4 mb-4">
                  <span className="bg-green-100 text-green-800 text-sm font-medium px-2.5 py-0.5 rounded">
                    100 Puan
                  </span>
                  {event.isCompleted ? (
                    <span className="bg-blue-100 text-blue-800 text-sm font-medium px-2.5 py-0.5 rounded">
                      Tamamlandı
                    </span>
                  ) : (
                    <span className="bg-yellow-100 text-yellow-800 text-sm font-medium px-2.5 py-0.5 rounded">
                      Devam Ediyor
                    </span>
                  )}
                </div>
                <p className="text-gray-600 mb-4">{event.description}</p>
              </div>
            </div>

            <div className="mb-4">
              <p className="text-gray-600 mb-2 flex items-center">
                <svg className="w-5 h-5 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span className="font-medium">Tarih:</span> {formattedDate}, {formattedTime}
              </p>
              
              <p className="text-gray-600 mb-2 flex items-center">
                <svg className="w-5 h-5 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span className="font-medium">Konum:</span> {event.locationAddress || event.location || 'Belirtilmemiş'}
              </p>
              
              <p className="text-gray-600 flex items-center">
                <svg className="w-5 h-5 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span className="font-medium">Organizatör:</span>{" "}
                {event.creator ? (
                  <Link 
                    to={`/profile/${event.creator.userId}`}
                    className="text-green-600 hover:text-green-700 ml-1"
                  >
                    {event.creator.name} {event.creator.surname}
                  </Link>
                ) : (
                  <span className="ml-1">Belirtilmemiş</span>
                )}
              </p>
            </div>

            <div className="mt-6">
              {/* Katıl/Ayrıl Butonu */}
              {currentUser && (
                <button
                  onClick={isParticipant ? handleLeaveEvent : handleJoinEvent}
                  disabled={joining}
                  className={`w-full ${
                    isParticipant ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'
                  } text-white px-4 py-2 rounded-lg transition-colors ${
                    joining ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  {joining ? 'İşlem yapılıyor...' : (isParticipant ? 'Etkinlikten Ayrıl' : 'Etkinliğe Katıl')}
                </button>
              )}

              {/* Etkinliği Tamamla Butonu */}
              {isCurrentUserOrganizer && event && !event.isCompleted && (
                <button
                  onClick={handleCompleteEvent}
                  disabled={completing}
                  className={`w-full mt-2 bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition-colors ${
                    completing ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  {completing ? 'Tamamlanıyor...' : 'Etkinliği Tamamla ve Puanları Dağıt'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Etkinlik Açıklaması */}
        <div className="p-6 border-t border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Etkinlik Açıklaması</h2>
          <div className="prose max-w-none text-gray-700">
            <p>{event.eventDescription || event.description}</p>
          </div>
        </div>
        
        {/* Harita */}
        <div className="p-6 border-t border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Etkinlik Konumu</h2>
          <div className="h-[300px] rounded-lg overflow-hidden">
            <MapContainer
              center={mapPosition}
              zoom={13}
              scrollWheelZoom={false}
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Marker position={mapPosition} icon={markerIcon}>
                <Popup>
                  <div className="text-center">
                    <strong>{event.eventName || event.title}</strong>
                    <p className="text-sm">{event.locationAddress || event.location}</p>
                  </div>
                </Popup>
              </Marker>
            </MapContainer>
          </div>
        </div>
        
        {/* Medya yükleme bölümü */}
        {renderMediaUploadSection()}
        
        {/* Galeri */}
        {galleryImages.length > 0 && (
          <div className="mt-6">
            <h3 className="text-lg font-medium text-gray-800 mb-4">Etkinlik Galerisi</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {galleryImages.map((img, index) => (
                <div key={index} className="relative rounded-lg overflow-hidden h-48">
                  <img
                    src={img}
                    alt={`Etkinlik görseli ${index + 1}`}
                    className="w-full h-full object-cover cursor-pointer"
                    onClick={() => openLightbox(index)}
                    onError={(e) => {
                      console.error('Resim yüklenirken hata:', img);
                      e.target.src = '/assets/images/default-event.jpg';
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Katılımcılar */}
        <div className="bg-white shadow-lg rounded-lg overflow-hidden mt-8 p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
            <FiUsers className="mr-2" /> Katılımcılar
          </h2>
          {renderParticipants()}
        </div>
      </div>

      {/* Lightbox */}
      <Lightbox 
        isOpen={lightboxOpen}
        onClose={closeLightbox}
        images={galleryImages}
        currentIndex={activeImage}
      />
    </div>
  );
};

export default EventDetails; 