import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { EventRowSkeleton } from '../components/ui/Skeleton';
import { getApiErrorMessage } from '../components/event/EventForm';
import StatusBadge from '../components/ui/StatusBadge';
import { getEventStatus, formatEventDate, ORGANIZER_STATUS } from '../utils/status';
import { FiPlus, FiUser, FiCalendar, FiLogOut, FiEye, FiEdit2, FiTrash2, FiUsers, FiAlertCircle } from 'react-icons/fi';
import Sprout from '../components/ui/Sprout';
import { FiBriefcase } from 'react-icons/fi';
import OrgAvatar from '../components/org/OrgAvatar';
import VerifiedBadge from '../components/org/VerifiedBadge';
import { getMyOrganizations } from '../utils/organizations';

const StatItem = ({ label, value, highlight, last }) => (
  <div className={last ? '' : 'border-b border-line pb-3'}>
    <p className="text-label text-ink-muted">{label}</p>
    <p className={`text-metric tabular-nums ${highlight ? 'text-primary' : 'text-ink'}`}>{value}</p>
  </div>
);

const Dashboard = () => {
  const { t } = useTranslation();
  const currentUser = api.auth.getCurrentUser();
  // Nesne her render'da yeniden oluşturulduğu için effect'e sadece sayı olan kimlik verilir
  const userId = currentUser?.userId || currentUser?.id;

  const [userEvents, setUserEvents] = useState([]);
  const [points, setPoints] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [eventToDelete, setEventToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [myOrgs, setMyOrgs] = useState([]);

  useEffect(() => {
    let active = true;
    getMyOrganizations({ refresh: true }).then((orgs) => active && setMyOrgs(orgs));
    return () => {
      active = false;
    };
  }, []);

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
        if (active) setError('dashboard.loadFailed');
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
      toast.success(t('dashboard.deleted'));
      setEventToDelete(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'dashboard.deleteFailed'));
    } finally {
      setDeleting(false);
    }
  };

  const createdCount = userEvents.filter((e) => e.createdBy === userId).length;

  return (
    <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
      <div className="mb-8">
        <h1 className="text-title-lg text-ink">{t('dashboard.greeting', { name: currentUser?.name || t('common.user') })}</h1>
        <p className="text-body text-ink-muted mt-2 max-w-2xl">
          {t('dashboard.welcome')}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Sol kenar */}
        <div className="col-span-1">
          <div className="card p-4">
            <h2 className="text-title-sm text-ink mb-3">{t('dashboard.quickAccess')}</h2>
            <nav className="space-y-1">
              <Link to="/profile" className="nav-link flex items-center gap-2 text-body">
                <FiUser size={18} aria-hidden="true" /> {t('nav.myProfile')}
              </Link>
              <Link to="/dashboard" className="nav-link nav-link-active flex items-center gap-2 text-body" aria-current="page">
                <FiCalendar size={18} aria-hidden="true" /> {t('nav.myEvents')}
              </Link>
              <Link to="/create-event" className="nav-link flex items-center gap-2 text-body">
                <FiPlus size={18} aria-hidden="true" /> {t('dashboard.createNew')}
              </Link>
              <button
                onClick={() => {
                  api.auth.logout();
                  window.location.href = '/login';
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-body text-danger hover:bg-danger-bg"
              >
                <FiLogOut size={18} aria-hidden="true" /> {t('nav.logout')}
              </button>
            </nav>
          </div>

          <div className="card p-4 mt-6">
            <h2 className="text-title-sm text-ink mb-3 flex items-center gap-2">
              <FiBriefcase size={18} className="text-forest-700" aria-hidden="true" />
              {t('dashboard.myOrgs')}
            </h2>
            {myOrgs.length === 0 ? (
              <p className="text-body-sm text-ink-muted mb-3">{t('dashboard.noOrgs')}</p>
            ) : (
              <ul className="space-y-1 mb-3">
                {myOrgs.map((org) => (
                  <li key={org.organizationId}>
                    <Link to={`/org/${org.slug}`} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-forest-50">
                      <OrgAvatar org={org} size="w-9 h-9 text-label" />
                      <span className="min-w-0">
                        <span className="flex items-center gap-1 text-label text-ink">
                          <span className="truncate">{org.name}</span>
                          {org.isVerified && <VerifiedBadge size={14} />}
                        </span>
                        <span className="block text-caption text-ink-muted">
                          {t(`org.roles.${org.role}`)}
                          {!org.isVerified && ` · ${t(org.isRejected ? 'org.rejected' : 'org.pending')}`}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link to="/organizations/new" className="btn btn-secondary btn-sm w-full">
              <FiPlus size={16} aria-hidden="true" /> {t('orgs.create')}
            </Link>
          </div>

          <div className="card p-4 mt-6">
            <h2 className="text-title-sm text-ink mb-4">{t('dashboard.stats')}</h2>
            <div className="space-y-4">
              <StatItem label={t('dashboard.organized')} value={loading ? '–' : createdCount} />
              <StatItem label={t('dashboard.joined')} value={loading ? '–' : userEvents.length} />
              <StatItem label={t('dashboard.totalPoints')} value={loading ? '–' : points} highlight last />
            </div>
          </div>
        </div>

        {/* Ana içerik */}
        <div className="col-span-1 md:col-span-2">
          <div className="card p-5 sm:p-6">
            <div className="flex justify-between items-center gap-3 mb-6">
              <h2 className="text-title-md text-ink">{t('nav.myEvents')}</h2>
              <Link to="/create-event" className="btn btn-primary btn-sm">
                <FiPlus size={18} aria-hidden="true" /> {t('dashboard.newEvent')}
              </Link>
            </div>

            {loading ? (
              <div className="space-y-4" role="status" aria-label={t('loading.events')}>
                <EventRowSkeleton />
                <EventRowSkeleton />
              </div>
            ) : error ? (
              <div className="alert alert-danger" role="alert">
                <FiAlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                {t(error)}
              </div>
            ) : userEvents.length === 0 ? (
              <div className="rounded-xl bg-forest-50 px-4 py-8 text-center">
                <Sprout className="w-20 h-20 mx-auto mb-2" />
                <p className="mb-4 text-body text-ink">{t('dashboard.empty')}</p>
                <Link to="/create-event" className="btn btn-secondary">
                  <FiPlus size={20} aria-hidden="true" /> {t('dashboard.createFirst')}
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
                            {t('common.participantCount', { count: event.participants?.length ?? event.participantCount ?? 0 })}
                          </span>
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap justify-end gap-2">
                        <Link to={`/events/${event.eventId}`} className="btn btn-secondary btn-sm">
                          <FiEye size={16} aria-hidden="true" /> {t('dashboard.view')}
                        </Link>
                        {/* Tamamlanmış etkinlik düzenlenemez ve silinemez; backend de reddeder */}
                        {isOwner && !event.isCompleted && (
                          <>
                            <Link to={`/events/${event.eventId}/edit`} className="btn btn-secondary btn-sm">
                              <FiEdit2 size={16} aria-hidden="true" /> {t('common.edit')}
                            </Link>
                            <button className="btn btn-danger-ghost btn-sm" onClick={() => setEventToDelete(event)}>
                              <FiTrash2 size={16} aria-hidden="true" /> {t('common.delete')}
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
        title={t('dashboard.deleteTitle')}
        message={t('dashboard.deleteMessage', { title: eventToDelete?.title || eventToDelete?.eventName || '' })}
        confirmLabel={deleting ? t('dashboard.deleting') : t('dashboard.deleteTitle')}
        danger
        onCancel={() => !deleting && setEventToDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default Dashboard;
