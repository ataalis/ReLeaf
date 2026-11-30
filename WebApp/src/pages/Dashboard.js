import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../services/api';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { EventRowSkeleton } from '../components/ui/Skeleton';
import { getApiErrorMessage } from '../components/event/EventForm';

const StatItem = ({ label, value, highlight, last }) => (
  <div className={last ? '' : 'border-b pb-3'}>
    <p className="text-sm text-gray-500">{label}</p>
    <p className={`text-xl font-semibold ${highlight ? 'text-brand-600' : 'text-gray-800'}`}>{value}</p>
  </div>
);

const Dashboard = () => {
  const currentUser = api.auth.getCurrentUser();
  // Nesne her render'da yeniden oluşturulduğu için effect'e sadece sayı olan kimlik verilir
  const userId = currentUser?.userId || currentUser?.id;

  const [userEvents, setUserEvents] = useState([]);
  const [points, setPoints] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [eventToDelete, setEventToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let active = true;

    const fetchData = async () => {
      try {
        setLoading(true);
        const [eventsRes, pointsRes] = await Promise.all([
          api.event.getUserEvents(userId),
          api.event.getUserPoints(userId).catch(() => ({ data: { totalPoints: 0 } })),
        ]);
        if (!active) return;
        setUserEvents(eventsRes.data || []);
        setPoints(pointsRes.data?.totalPoints || 0);
        setError(null);
      } catch {
        if (active) setError('Etkinlikleriniz yüklenirken bir hata oluştu.');
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchData();
    return () => {
      active = false;
    };
  }, [userId]);

  const handleDelete = async () => {
    if (!eventToDelete) return;
    try {
      setDeleting(true);
      await api.event.deleteEvent(eventToDelete.eventId);
      setUserEvents((prev) => prev.filter((e) => e.eventId !== eventToDelete.eventId));
      toast.success('Etkinlik silindi.');
      setEventToDelete(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Etkinlik silinirken bir hata oluştu.'));
    } finally {
      setDeleting(false);
    }
  };

  const createdCount = userEvents.filter((e) => e.createdBy === userId).length;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="bg-white shadow-md rounded-lg p-6 mb-8">
        <h1 className="text-2xl font-bold text-gray-800">Merhaba, {currentUser?.name || 'Kullanıcı'}</h1>
        <p className="text-gray-600 mt-2">
          Kontrol panelinize hoş geldiniz. Buradan etkinliklerinizi yönetebilir ve yeni etkinlikler oluşturabilirsiniz.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Sol kenar */}
        <div className="col-span-1">
          <div className="bg-white shadow-md rounded-lg p-4">
            <h2 className="font-semibold text-lg text-gray-800 mb-4">Hızlı Erişim</h2>
            <nav className="space-y-2">
              <Link to="/profile" className="block px-4 py-2 text-gray-700 hover:bg-brand-50 hover:text-brand-700 rounded-md">
                Profilim
              </Link>
              <Link to="/dashboard" className="block px-4 py-2 text-brand-700 bg-brand-50 font-medium rounded-md">
                Etkinliklerim
              </Link>
              <Link to="/create-event" className="block px-4 py-2 text-gray-700 hover:bg-brand-50 hover:text-brand-700 rounded-md">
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
              <StatItem label="Düzenlediğim Etkinlikler" value={loading ? '–' : createdCount} />
              <StatItem label="Katıldığım Etkinlikler" value={loading ? '–' : userEvents.length} />
              <StatItem label="Toplam Puan" value={loading ? '–' : points} highlight last />
            </div>
          </div>
        </div>

        {/* Ana içerik */}
        <div className="col-span-1 md:col-span-2">
          <div className="bg-white shadow-md rounded-lg p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-800">Etkinliklerim</h2>
              <Link to="/create-event" className="px-4 py-2 bg-brand-600 text-white rounded-md hover:bg-brand-700 transition-colors">
                Yeni Etkinlik
              </Link>
            </div>

            {loading ? (
              <div className="space-y-4" role="status" aria-label="Etkinlikler yükleniyor">
                <EventRowSkeleton />
                <EventRowSkeleton />
              </div>
            ) : error ? (
              <div className="bg-red-100 border border-red-200 text-red-700 px-4 py-3 rounded">{error}</div>
            ) : userEvents.length === 0 ? (
              <div className="bg-gray-100 border border-gray-200 text-gray-700 px-4 py-5 rounded text-center">
                <p className="mb-3">Henüz hiç etkinliğiniz bulunmuyor.</p>
                <Link
                  to="/create-event"
                  className="inline-block px-4 py-2 bg-brand-600 text-white rounded-md hover:bg-brand-700 transition-colors"
                >
                  İlk Etkinliğini Oluştur
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {userEvents.map((event) => {
                  const isOwner = event.createdBy === userId;
                  return (
                    <div key={event.eventId} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex justify-between gap-4">
                        <div className="min-w-0">
                          <h3 className="font-semibold text-lg text-gray-800">{event.title || event.eventName}</h3>
                          <p className="text-gray-600 text-sm mt-1">{new Date(event.eventDate).toLocaleDateString('tr-TR')}</p>
                          <p className="text-gray-700 mt-2 line-clamp-2">{event.description || event.eventDescription}</p>
                        </div>
                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <span className="inline-block px-2 py-1 bg-brand-100 text-brand-800 text-xs rounded-full">
                            {event.participants?.length ?? event.participantCount ?? 0} Katılımcı
                          </span>
                          {isOwner && (
                            <span className="inline-block px-2 py-1 bg-amber-100 text-amber-800 text-xs rounded-full">Organizatör</span>
                          )}
                        </div>
                      </div>
                      <div className="mt-4 flex justify-end space-x-2">
                        <Link
                          to={`/events/${event.eventId}`}
                          className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors text-sm"
                        >
                          Görüntüle
                        </Link>
                        {isOwner && (
                          <>
                            <Link
                              to={`/events/${event.eventId}/edit`}
                              className="px-3 py-1.5 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors text-sm"
                            >
                              Düzenle
                            </Link>
                            <button
                              className="px-3 py-1.5 bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors text-sm"
                              onClick={() => setEventToDelete(event)}
                            >
                              Sil
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={!!eventToDelete}
        title="Etkinliği sil"
        message={`"${eventToDelete?.title || eventToDelete?.eventName || ''}" etkinliği, katılımcıları ve fotoğraf bağlantılarıyla birlikte kalıcı olarak silinecek. Bu işlem geri alınamaz.`}
        confirmLabel={deleting ? 'Siliniyor...' : 'Sil'}
        danger
        onCancel={() => !deleting && setEventToDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default Dashboard;
