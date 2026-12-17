import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../services/api';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { EventRowSkeleton } from '../components/ui/Skeleton';
import { getApiErrorMessage } from '../components/event/EventForm';
import StatusBadge from '../components/ui/StatusBadge';
import { getEventStatus, formatEventDate, ORGANIZER_STATUS } from '../utils/status';
import { FiPlus, FiUser, FiCalendar, FiLogOut, FiEye, FiEdit2, FiTrash2, FiUsers, FiAlertCircle } from 'react-icons/fi';
import Sprout from '../components/ui/Sprout';

const StatItem = ({ label, value, highlight, last }) => (
  <div className={last ? '' : 'border-b border-line pb-3'}>
    <p className="text-label text-ink-muted">{label}</p>
    <p className={`text-metric tabular-nums ${highlight ? 'text-primary' : 'text-ink'}`}>{value}</p>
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
    <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
      <div className="mb-8">
        <h1 className="text-title-lg text-ink">Merhaba, {currentUser?.name || 'Kullanıcı'}</h1>
        <p className="text-body text-ink-muted mt-2 max-w-2xl">
          Kontrol panelinize hoş geldiniz. Buradan etkinliklerinizi yönetebilir ve yeni etkinlikler oluşturabilirsiniz.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Sol kenar */}
        <div className="col-span-1">
          <div className="card p-4">
            <h2 className="text-title-sm text-ink mb-3">Hızlı erişim</h2>
            <nav className="space-y-1">
              <Link to="/profile" className="nav-link flex items-center gap-2 text-body">
                <FiUser size={18} aria-hidden="true" /> Profilim
              </Link>
              <Link to="/dashboard" className="nav-link nav-link-active flex items-center gap-2 text-body" aria-current="page">
                <FiCalendar size={18} aria-hidden="true" /> Etkinliklerim
              </Link>
              <Link to="/create-event" className="nav-link flex items-center gap-2 text-body">
                <FiPlus size={18} aria-hidden="true" /> Yeni etkinlik oluştur
              </Link>
              <button
                onClick={() => {
                  api.auth.logout();
                  window.location.href = '/login';
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-body text-danger hover:bg-danger-bg"
              >
                <FiLogOut size={18} aria-hidden="true" /> Çıkış yap
              </button>
            </nav>
          </div>

          <div className="card p-4 mt-6">
            <h2 className="text-title-sm text-ink mb-4">İstatistikler</h2>
            <div className="space-y-4">
              <StatItem label="Düzenlediğim etkinlikler" value={loading ? '–' : createdCount} />
              <StatItem label="Katıldığım etkinlikler" value={loading ? '–' : userEvents.length} />
              <StatItem label="Toplam puan" value={loading ? '–' : points} highlight last />
            </div>
          </div>
        </div>

        {/* Ana içerik */}
        <div className="col-span-1 md:col-span-2">
          <div className="card p-5 sm:p-6">
            <div className="flex justify-between items-center gap-3 mb-6">
              <h2 className="text-title-md text-ink">Etkinliklerim</h2>
              <Link to="/create-event" className="btn btn-primary btn-sm">
                <FiPlus size={18} aria-hidden="true" /> Yeni etkinlik
              </Link>
            </div>

            {loading ? (
              <div className="space-y-4" role="status" aria-label="Etkinlikler yükleniyor">
                <EventRowSkeleton />
                <EventRowSkeleton />
              </div>
            ) : error ? (
              <div className="alert alert-danger" role="alert">
                <FiAlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                {error}
              </div>
            ) : userEvents.length === 0 ? (
              <div className="rounded-xl bg-forest-50 px-4 py-8 text-center">
                <Sprout className="w-20 h-20 mx-auto mb-2" />
                <p className="mb-4 text-body text-ink">Henüz bir etkinliğin yok. İlk etkinliği sen oluştur.</p>
                <Link to="/create-event" className="btn btn-secondary">
                  <FiPlus size={20} aria-hidden="true" /> İlk etkinliğini oluştur
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {userEvents.map((event) => {
                  const isOwner = event.createdBy === userId;
                  return (
                    <div key={event.eventId} className="border border-line rounded-2xl p-4">
                      <div className="flex justify-between gap-4">
                        <div className="min-w-0">
                          <h3 className="text-title-sm text-ink">{event.title || event.eventName}</h3>
                          <p className="flex items-center gap-1.5 text-caption text-ink-muted mt-1">
                            <FiCalendar size={14} aria-hidden="true" /> {formatEventDate(event.eventDate)}
                          </p>
                          <p className="text-body-sm text-ink-muted mt-2 line-clamp-2">{event.description || event.eventDescription}</p>
                        </div>
                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <StatusBadge status={getEventStatus(event)} />
                          {isOwner && <StatusBadge status={ORGANIZER_STATUS} />}
                          <span className="flex items-center gap-1 text-caption text-ink-muted">
                            <FiUsers size={14} aria-hidden="true" />
                            <span className="tabular-nums">{event.participants?.length ?? event.participantCount ?? 0}</span> katılımcı
                          </span>
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap justify-end gap-2">
                        <Link to={`/events/${event.eventId}`} className="btn btn-secondary btn-sm">
                          <FiEye size={16} aria-hidden="true" /> Görüntüle
                        </Link>
                        {/* Tamamlanmış etkinlik düzenlenemez ve silinemez; backend de reddeder */}
                        {isOwner && !event.isCompleted && (
                          <>
                            <Link to={`/events/${event.eventId}/edit`} className="btn btn-secondary btn-sm">
                              <FiEdit2 size={16} aria-hidden="true" /> Düzenle
                            </Link>
                            <button className="btn btn-danger-ghost btn-sm" onClick={() => setEventToDelete(event)}>
                              <FiTrash2 size={16} aria-hidden="true" /> Sil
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
        confirmLabel={deleting ? 'Siliniyor…' : 'Etkinliği sil'}
        danger
        onCancel={() => !deleting && setEventToDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default Dashboard;
