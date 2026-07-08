import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

const Dashboard = () => {
  const [userEvents, setUserEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const currentUser = api.auth.getCurrentUser();

  useEffect(() => {
    const fetchUserEvents = async () => {
      try {
        setLoading(true);
        // Kullanıcı ID'si ile etkinlikleri çekiyoruz
        const userId = currentUser?.userId || currentUser?.id;
        const response = await api.event.getUserEvents(userId);
        setUserEvents(response.data);
        setError(null);
      } catch (err) {
        console.error('Kullanıcı etkinliklerini yükleme hatası:', err);
        setError('Etkinlikleriniz yüklenirken bir hata oluştu.');
      } finally {
        setLoading(false);
      }
    };

    fetchUserEvents();
  }, [currentUser]);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="bg-white shadow-md rounded-lg p-6 mb-8">
        <h1 className="text-2xl font-bold text-gray-800">Merhaba, {currentUser?.name || 'Kullanıcı'}</h1>
        <p className="text-gray-600 mt-2">Kontrol panelinize hoş geldiniz. Buradan etkinliklerinizi yönetebilir ve yeni etkinlikler oluşturabilirsiniz.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Sol Sidebar */}
        <div className="col-span-1">
          <div className="bg-white shadow-md rounded-lg p-4">
            <h2 className="font-semibold text-lg text-gray-800 mb-4">Hızlı Erişim</h2>
            <nav className="space-y-2">
              <Link 
                to="/profile" 
                className="block px-4 py-2 text-gray-700 hover:bg-green-50 hover:text-green-700 rounded-md"
              >
                Profilim
              </Link>
              <Link 
                to="/dashboard" 
                className="block px-4 py-2 text-green-700 bg-green-50 font-medium rounded-md"
              >
                Etkinliklerim
              </Link>
              <Link 
                to="/create-event" 
                className="block px-4 py-2 text-gray-700 hover:bg-green-50 hover:text-green-700 rounded-md"
              >
                Yeni Etkinlik Oluştur
              </Link>
              <button 
                onClick={() => {
                  api.auth.logout();
                  window.location.href = '/login';
                }}
                className="block w-full text-left px-4 py-2 text-red-700 hover:bg-red-50 rounded-md"
              >
                Çıkış Yap
              </button>
            </nav>
          </div>

          <div className="bg-white shadow-md rounded-lg p-4 mt-6">
            <h2 className="font-semibold text-lg text-gray-800 mb-4">İstatistikler</h2>
            <div className="space-y-4">
              <div className="border-b pb-3">
                <p className="text-sm text-gray-500">Toplam Etkinlikler</p>
                <p className="text-xl font-semibold text-gray-800">{userEvents.length || 0}</p>
              </div>
              <div className="border-b pb-3">
                <p className="text-sm text-gray-500">Toplam Katılım</p>
                <p className="text-xl font-semibold text-gray-800">0</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Toplam Puanlar</p>
                <p className="text-xl font-semibold text-green-600">0</p>
              </div>
            </div>
          </div>
        </div>

        {/* Ana İçerik */}
        <div className="col-span-1 md:col-span-2">
          <div className="bg-white shadow-md rounded-lg p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-800">Etkinliklerim</h2>
              <Link 
                to="/create-event" 
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
              >
                Yeni Etkinlik
              </Link>
            </div>

            {loading ? (
              <div className="flex justify-center items-center h-40">
                <p className="text-gray-500">Etkinlikler yükleniyor...</p>
              </div>
            ) : error ? (
              <div className="bg-red-100 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            ) : userEvents.length === 0 ? (
              <div className="bg-gray-100 border border-gray-200 text-gray-700 px-4 py-5 rounded text-center">
                <p className="mb-3">Henüz hiç etkinliğiniz bulunmuyor.</p>
                <Link 
                  to="/create-event" 
                  className="inline-block px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                >
                  İlk Etkinliğini Oluştur
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {userEvents.map((event) => (
                  <div 
                    key={event.eventId} 
                    className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                  >
                    <div className="flex justify-between">
                      <div>
                        <h3 className="font-semibold text-lg text-gray-800">{event.eventName}</h3>
                        <p className="text-gray-600 text-sm mt-1">
                          {new Date(event.eventDate).toLocaleDateString('tr-TR')}
                        </p>
                        <p className="text-gray-700 mt-2 line-clamp-2">{event.eventDescription}</p>
                      </div>
                      <div className="flex flex-col items-end">
                        <span className="inline-block px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                          {event.participantCount || 0} Katılımcı
                        </span>
                      </div>
                    </div>
                    <div className="mt-4 flex justify-end space-x-2">
                      <Link 
                        to={`/events/${event.eventId}`}
                        className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors text-sm"
                      >
                        Görüntüle
                      </Link>
                      <Link 
                        to={`/events/${event.eventId}/edit`}
                        className="px-3 py-1.5 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors text-sm"
                      >
                        Düzenle
                      </Link>
                      <button 
                        className="px-3 py-1.5 bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors text-sm"
                        onClick={() => {
                          // Silme işlemi burada yapılabilir
                          if (window.confirm('Bu etkinliği silmek istediğinize emin misiniz?')) {
                            // api.event.deleteEvent(event.eventId);
                            console.log('Etkinlik silindi:', event.eventId);
                          }
                        }}
                      >
                        Sil
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard; 