import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { userService, mediaService, authService, eventService } from '../services/api';
import { FiAward, FiCalendar, FiImage, FiUser, FiPlus } from 'react-icons/fi';
import MediaUpload from '../components/MediaUpload';
import api from '../services/api';

const UserProfile = () => {
  const { userId: urlUserId } = useParams();
  const currentAuthUser = authService.getCurrentUser();
  
  // URL'de userId yoksa ve kullanıcı giriş yapmışsa, kendi profilini göster
  const userId = urlUserId || (currentAuthUser ? currentAuthUser.userId : null);
  
  const [user, setUser] = useState(null);
  const [userMedia, setUserMedia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isCurrentUser, setIsCurrentUser] = useState(false);
  const [userEvents, setUserEvents] = useState([]);
  const [activeTab, setActiveTab] = useState('etkinlikler');
  const [userPoints, setUserPoints] = useState(0);
  const [showMediaUpload, setShowMediaUpload] = useState(false);
  
  // Profil düzenleme durumu
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    surname: '',
    email: ''
  });

  useEffect(() => {
    if (!userId) {
      setError('Kullanıcı bulunamadı veya giriş yapılmadı.');
      setLoading(false);
      return;
    }
    
    const fetchUserData = async () => {
      try {
        setLoading(true);
        
        // Kullanıcı bilgilerini getir
        try {
          const userResponse = await userService.getUserProfile(userId);
          const userData = userResponse.data;
          setUser(userData);
          
          // Form verilerini ilklendir
          setFormData({
            name: userData.name || '',
            surname: userData.surname || '',
            email: userData.email || ''
          });
        } catch (error) {
          console.error('Kullanıcı profili getirme hatası:', error);
          setError('Kullanıcı bilgileri yüklenirken bir hata oluştu.');
          setUser({
            name: 'Kullanıcı',
            surname: 'Bulunamadı',
            profileImage: '/assets/images/default-user.png'
          });
        }
        
        // Kullanıcı medyalarını getir
        try {
          const mediaResponse = await mediaService.getUserMedia(userId);
          setUserMedia(mediaResponse.data || []);
        } catch (error) {
          console.error('Kullanıcı medyaları getirme hatası:', error);
          setUserMedia([]);
        }
        
        // Kullanıcının etkinliklerini getir
        try {
          const eventsResponse = await eventService.getUserEvents(userId);
          if (eventsResponse && eventsResponse.data) {
            setUserEvents(eventsResponse.data);
          } else {
            setUserEvents([]);
          }
        } catch (error) {
          console.error('Kullanıcı etkinlikleri getirme hatası:', error);
          setUserEvents([]);
        }
        
        // Mevcut kullanıcı kontrolü
        const currentUser = authService.getCurrentUser();
        setIsCurrentUser(currentUser && currentUser.userId === parseInt(userId));
        
        // Kullanıcının puanını getir
        try {
          const pointsResponse = await api.get(`/api/events/users/${userId}/points`);
          setUserPoints(pointsResponse.data.totalPoints);
        } catch (error) {
          console.error('Kullanıcı puanı getirilirken hata:', error);
          setUserPoints(0);
        }
        
      } catch (error) {
        console.error('Kullanıcı profili yükleme ana hatası:', error);
        setError('Kullanıcı bilgileri yüklenirken bir hata oluştu.');
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [userId]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      await userService.updateUserProfile(userId, formData);
      
      // Kullanıcı bilgilerini güncelle
      setUser(prev => ({
        ...prev,
        ...formData
      }));
      
      // Düzenleme modundan çık
      setIsEditing(false);
      
      // Başarı mesajı göster
      alert('Profiliniz başarıyla güncellendi!');
    } catch (err) {
      console.error('Profil güncelleme hatası:', err);
      alert('Profil güncellenirken bir hata oluştu. Lütfen tekrar deneyin.');
    }
  };

  // Tab içeriklerini render et
  const renderTabContent = () => {
    switch (activeTab) {
      case 'etkinlikler':
        return renderEventsTab();
      case 'medya':
        return renderMediaTab();
      case 'rozetler':
        return renderBadgesTab();
      default:
        return renderEventsTab();
    }
  };

  // Etkinlikler sekmesi
  const renderEventsTab = () => {
    if (!userEvents || userEvents.length === 0) {
      return (
        <div className="text-center py-8">
          <p className="text-gray-500">Bu kullanıcının henüz katıldığı etkinlik bulunmuyor.</p>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {userEvents.map(event => (
          <Link 
            key={event.eventId} 
            to={`/events/${event.eventId}`}
            className="border rounded-lg overflow-hidden hover:shadow-md transition-shadow"
          >
            <div className="h-40 bg-gray-200 relative">
              {event.coverImage ? (
                <img 
                  src={event.coverImage} 
                  alt={event.eventName || event.title} 
                  className="w-full h-full object-cover" 
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-green-100 text-green-800">
                  <span>{(event.eventName || event.title).charAt(0)}</span>
                </div>
              )}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent text-white p-3">
                <h4 className="font-medium">{event.eventName || event.title}</h4>
                <p className="text-sm opacity-90">
                  {new Date(event.eventDate).toLocaleDateString('tr-TR')}
                </p>
                {event.isOrganizer && (
                  <span className="absolute top-3 right-3 bg-green-500 text-white text-xs px-2 py-1 rounded-md">
                    Organizatör
                  </span>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>
    );
  };

  // Medya sekmesi
  const renderMediaTab = () => {
    const handleMediaUploadSuccess = (media) => {
      setUserMedia(prevMedia => [...prevMedia, media]);
      setShowMediaUpload(false);
    };

    const handleDeleteMedia = async (mediaId) => {
      try {
        await mediaService.deleteMedia(mediaId);
        setUserMedia(prevMedia => prevMedia.filter(m => m.mediaId !== mediaId));
      } catch (error) {
        console.error('Medya silme hatası:', error);
        alert('Medya silinirken bir hata oluştu.');
      }
    };

    return (
      <div>
        {isCurrentUser && (
          <div className="mb-4">
            {showMediaUpload ? (
              <MediaUpload 
                userId={userId} 
                onSuccess={handleMediaUploadSuccess}
                onCancel={() => setShowMediaUpload(false)}
              />
            ) : (
              <button
                onClick={() => setShowMediaUpload(true)}
                className="flex items-center justify-center w-full p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 transition-colors"
              >
                <FiPlus className="mr-2" />
                Yeni Medya Ekle
              </button>
            )}
          </div>
        )}
        
        {!userMedia || userMedia.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500">Bu kullanıcının henüz paylaşımı bulunmuyor.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {userMedia.map(item => (
              <div key={item.mediaId} className="rounded-lg overflow-hidden shadow-sm border border-gray-200 relative">
                <img 
                  src={item.filePath?.startsWith('http') 
                    ? item.filePath 
                    : `http://localhost:5000${item.filePath}`} 
                  alt={item.description || "Kullanıcı paylaşımı"} 
                  className="w-full h-40 object-cover"
                  onError={(e) => {
                    console.error('Medya yüklenemedi:', item.filePath);
                    e.target.src = '/assets/images/default-event.jpg';
                  }}
                />
                {item.description && (
                  <div className="p-2">
                    <p className="text-sm text-gray-700">{item.description}</p>
                    {item.createdAt && (
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(item.createdAt).toLocaleDateString('tr-TR')}
                      </p>
                    )}
                  </div>
                )}
                
                {isCurrentUser && (
                  <button
                    onClick={() => handleDeleteMedia(item.mediaId)}
                    className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full hover:bg-red-600 transition-colors"
                    aria-label="Medyayı sil"
                    tabIndex="0"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // Rozetler sekmesi
  const renderBadgesTab = () => {
    const badges = user?.badges || [];

    return (
      <div className="py-6">
        <div className="text-center mb-8">
          <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <FiAward className="text-green-600 w-8 h-8" />
          </div>
          <h3 className="text-lg font-semibold text-gray-800">Rozet Vitrini</h3>
          <p className="text-gray-500 mt-2">Kullanıcının kazandığı tüm rozetler</p>
        </div>

        {badges.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {badges.map((badge, index) => (
              <div key={index} className="flex flex-col items-center p-4 bg-white rounded-lg border border-gray-200 hover:shadow-md transition-all">
                <div className="w-16 h-16 rounded-full bg-green-50 mb-3 flex items-center justify-center">
                  <span className="text-2xl">{badge.icon || '🏆'}</span>
                </div>
                <h4 className="font-medium text-gray-800">{badge.name}</h4>
                <p className="text-xs text-gray-500 text-center mt-2">{badge.description}</p>
                {badge.earnedAt && (
                  <span className="mt-3 text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                    {new Date(badge.earnedAt).toLocaleDateString('tr-TR')} tarihinde kazanıldı
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-10 bg-gray-50 rounded-lg">
            <p className="text-gray-500 mb-3">Bu kullanıcı henüz rozet kazanmamış</p>
            <p className="text-sm text-gray-400">Etkinliklere katılarak veya düzenleyerek rozet kazanılabilir</p>
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <p className="text-gray-500">Kullanıcı bilgileri yükleniyor...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-100 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-gray-100 border border-gray-200 text-gray-700 px-4 py-3 rounded">
          Kullanıcı bulunamadı.
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Üst başlık ve navigasyon */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              {isCurrentUser ? 'Profilim' : `${user?.name || 'Kullanıcı'} Profili`}
            </h1>
            <div className="text-sm text-gray-500 mt-1">
              <Link to="/" className="hover:text-green-600">Ana Sayfa</Link>
              <span className="mx-2">/</span>
              <span>Profil</span>
              {!isCurrentUser && <span className="mx-2">/</span>}
              {!isCurrentUser && <span>{user?.name || 'Kullanıcı'}</span>}
            </div>
          </div>
          
          {/* Kendi profilinde ise ana sayfaya, değilse geri dön butonu */}
          {!isCurrentUser && (
            <button 
              onClick={() => window.history.back()}
              className="flex items-center text-green-600 hover:text-green-700"
            >
              <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Geri Dön
            </button>
          )}
        </div>
      </div>

      <div className="bg-white shadow-md rounded-lg overflow-hidden">
        <div className="relative h-48 bg-green-100">
          {user.profileImage ? (
            <img 
              src={user.profileImage.startsWith('http') 
                ? user.profileImage 
                : `http://localhost:5000${user.profileImage}`} 
              alt={`${user.name} ${user.surname}`} 
              className="w-32 h-32 rounded-full absolute bottom-0 left-10 transform translate-y-1/2 border-4 border-white object-cover shadow-md"
              onError={(e) => {
                console.error('Profil fotoğrafı yüklenemedi:', user.profileImage);
                e.target.src = '/assets/images/default-user.png';
              }}
            />
          ) : (
            <div className="w-32 h-32 rounded-full absolute bottom-0 left-10 transform translate-y-1/2 border-4 border-white bg-green-500 flex items-center justify-center shadow-md">
              <span className="text-white text-2xl font-bold">
                {user.name.charAt(0)}{user.surname.charAt(0)}
              </span>
            </div>
          )}
        </div>

        <div className="pt-20 px-8 pb-8">
          {isEditing ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700">Ad</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                  required
                />
              </div>
              
              <div>
                <label htmlFor="surname" className="block text-sm font-medium text-gray-700">Soyad</label>
                <input
                  type="text"
                  id="surname"
                  name="surname"
                  value={formData.surname}
                  onChange={handleInputChange}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                  required
                />
              </div>
              
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700">E-posta</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                  required
                />
              </div>
              
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                >
                  Kaydet
                </button>
              </div>
            </form>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-gray-800">
                {user.name} {user.surname}
              </h1>
              <p className="text-gray-600 mt-1">{user.email}</p>
              <div className="mt-2 flex items-center space-x-2">
                <span className="bg-green-100 text-green-800 text-sm font-medium px-2.5 py-0.5 rounded">
                  Toplam Puan: {userPoints}
                </span>
              </div>
              
              {user.badges && user.badges.length > 0 && (
                <div className="mt-4">
                  <h2 className="text-lg font-semibold text-gray-700 mb-2">Rozetler</h2>
                  <div className="flex flex-wrap gap-2">
                    {user.badges.map(badge => (
                      <div 
                        key={badge.badgeId} 
                        className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full"
                        title={badge.badgeDescription}
                      >
                        {badge.badgeName}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {isCurrentUser && (
                <div className="mt-6">
                  <button
                    onClick={() => setIsEditing(true)}
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                    aria-label="Profili düzenle"
                    tabIndex="0"
                  >
                    Profili Düzenle
                  </button>
                </div>
              )}
            </>
          )}
          
          {/* Sekmeler */}
          <div className="mt-8 border-t border-gray-200 pt-6">
            <div className="flex border-b">
              <button
                onClick={() => setActiveTab('etkinlikler')}
                className={`px-4 py-3 font-medium text-sm flex items-center ${
                  activeTab === 'etkinlikler'
                    ? 'text-green-600 border-b-2 border-green-500'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <FiCalendar className="mr-2" />
                Etkinlikler
              </button>
              <button
                onClick={() => setActiveTab('medya')}
                className={`px-4 py-3 font-medium text-sm flex items-center ${
                  activeTab === 'medya'
                    ? 'text-green-600 border-b-2 border-green-500'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <FiImage className="mr-2" />
                Medya
              </button>
              <button
                onClick={() => setActiveTab('rozetler')}
                className={`px-4 py-3 font-medium text-sm flex items-center ${
                  activeTab === 'rozetler'
                    ? 'text-green-600 border-b-2 border-green-500'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <FiAward className="mr-2" />
                Rozetler
              </button>
            </div>
            
            {/* Tab İçeriği */}
            <div className="py-6">
              {renderTabContent()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfile; 