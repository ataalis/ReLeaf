import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiAlertCircle, FiArrowLeft, FiCalendar, FiCheckCircle, FiEdit2, FiExternalLink, FiMapPin, FiPlus, FiUsers } from 'react-icons/fi';
import api from '../services/api';
import EventCard from '../components/ui/EventCard';
import Reveal from '../components/ui/Reveal';
import Sprout from '../components/ui/Sprout';
import { Skeleton } from '../components/ui/Skeleton';
import OrgAvatar from '../components/org/OrgAvatar';
import OrgTypeTag from '../components/org/OrgTypeTag';
import VerifiedBadge from '../components/org/VerifiedBadge';
import { formatOrgLocation } from '../utils/organizations';
import { getParticipantCount, getPastEvents, getUpcomingEvents } from '../utils/events';
import { getEventStatus, formatLongDate } from '../utils/status';
import { formatNumber } from '../i18n';

const Stat = ({ icon: Icon, value, label }) => (
  <div className="rounded-xl bg-forest-50 p-3">
    <Icon size={16} className="text-forest-700" aria-hidden="true" />
    <p className="text-title-md text-ink tabular-nums mt-1">{formatNumber(value)}</p>
    <p className="text-caption text-ink-muted">{label}</p>
  </div>
);

// /org/:slug: kuruluşun sayfası. Onaylanana kadar yalnızca yöneticileri ve platform yöneticisi açabilir
const OrganizationProfile = () => {
  const { t } = useTranslation();
  const { slug } = useParams();
  const navigate = useNavigate();
  const [org, setOrg] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [tab, setTab] = useState('upcoming');

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([api.organization.get(slug), api.organization.getEvents(slug).catch(() => ({ data: [] }))])
      .then(([orgRes, eventsRes]) => {
        if (!active) return;
        setOrg(orgRes.data);
        setEvents(Array.isArray(eventsRes.data) ? eventsRes.data : []);
        setNotFound(false);
      })
      .catch(() => active && setNotFound(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [slug]);

  const upcoming = useMemo(() => getUpcomingEvents(events), [events]);
  const past = useMemo(() => getPastEvents(events), [events]);

  useEffect(() => {
    if (org) document.title = `${org.name} | reLeaf`;
    return () => {
      document.title = 'reLeaf';
    };
  }, [org]);

  if (loading) {
    return (
      <div className="max-w-content mx-auto px-4 lg:px-6 py-8" role="status" aria-label={t('org.loading')}>
        <div className="card p-6 flex gap-4">
          <Skeleton className="w-20 h-20 rounded-2xl" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !org) {
    return (
      <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
        <div className="alert alert-warning" role="alert">
          <FiAlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          {t('org.notFound')}
        </div>
        <Link to="/organizations" className="btn btn-ghost mt-4 -ml-3">
          <FiArrowLeft size={18} aria-hidden="true" />
          {t('org.allOrgs')}
        </Link>
      </div>
    );
  }

  const canManage = Boolean(org.myRole);
  const location = formatOrgLocation(org);
  const list = tab === 'past' ? past : upcoming;
  const websiteLabel = org.website?.replace(/^https?:\/\//, '').replace(/\/$/, '');

  return (
    <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
      <Link to="/organizations" className="btn btn-ghost btn-sm -ml-3 mb-4">
        <FiArrowLeft size={16} aria-hidden="true" />
        {t('org.allOrgs')}
      </Link>

      <section className="card p-5 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <OrgAvatar org={org} size="w-20 h-20 text-title-lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <OrgTypeTag type={org.type} />
              {org.isVerified ? (
                <VerifiedBadge withLabel />
              ) : (
                <span className="badge bg-warning-bg text-warning">{t(org.isRejected ? 'org.rejected' : 'org.pending')}</span>
              )}
            </div>
            <h1 className="mt-2 text-title-lg text-ink break-words">{org.name}</h1>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-body-sm text-ink-muted">
              {location && (
                <span className="flex items-center gap-1.5">
                  <FiMapPin size={14} aria-hidden="true" />
                  {location}
                </span>
              )}
              {org.website && (
                <a href={org.website} target="_blank" rel="noopener noreferrer nofollow" className="link flex items-center gap-1.5">
                  <FiExternalLink size={14} aria-hidden="true" />
                  {websiteLabel}
                </a>
              )}
              <span>{t('org.since', { date: formatLongDate(org.createdAt) })}</span>
            </div>
            {org.description && <p className="mt-4 max-w-prose text-body text-ink whitespace-pre-line">{org.description}</p>}
          </div>
          {canManage && (
            <div className="flex flex-col gap-2 sm:w-56 shrink-0">
              {org.isVerified && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => navigate('/create-event', { state: { organizationId: org.organizationId } })}
                >
                  <FiPlus size={18} aria-hidden="true" />
                  {t('org.createEvent')}
                </button>
              )}
              <Link to={`/org/${org.slug}/edit`} className="btn btn-secondary">
                <FiEdit2 size={16} aria-hidden="true" />
                {t('org.manage')}
              </Link>
            </div>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat icon={FiCalendar} value={org.stats?.eventCount || 0} label={t('org.stats.events')} />
          <Stat icon={FiCalendar} value={org.stats?.upcomingEventCount || 0} label={t('org.stats.upcoming')} />
          <Stat icon={FiCheckCircle} value={org.stats?.completedEventCount || 0} label={t('org.stats.completed')} />
          <Stat icon={FiUsers} value={org.stats?.participationCount || 0} label={t('org.stats.participation')} />
        </div>

        {!org.isVerified && (
          <div className="alert alert-notice mt-6">
            <FiAlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            {org.isRejected ? (
              <span className="min-w-0 whitespace-pre-line break-words">
                {t('org.rejectedNote', { reason: org.rejectionReason })}
              </span>
            ) : (
              t('org.pendingNote')
            )}
          </div>
        )}
      </section>

      <section className="mt-8">
        <div className="mb-4 flex gap-1 border-b border-line" role="tablist" aria-label={t('events.statusTabs')}>
          {[
            ['upcoming', t('events.tabs.upcoming'), upcoming.length],
            ['past', t('events.tabs.past'), past.length],
          ].map(([key, label, count]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={`-mb-px px-4 py-3 text-label border-b-2 transition-colors ${
                tab === key ? 'text-primary border-primary' : 'text-ink-muted border-transparent hover:text-primary'
              }`}
            >
              {label}
              <span className="ml-2 rounded-full bg-surface-muted px-2 py-0.5 text-caption tabular-nums">{count}</span>
            </button>
          ))}
        </div>

        {list.length === 0 ? (
          <div className="card p-8 flex flex-col items-center text-center gap-3">
            <Sprout className="w-20 h-20" />
            <p className="text-body text-ink">{tab === 'past' ? t('events.emptyPast') : t('org.noUpcoming')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {list.map((event, i) => (
              <Reveal key={event.eventId} delay={Math.min(i, 5) * 60} className="flex [&>*]:w-full">
                <EventCard
                  event={event}
                  participantCount={getParticipantCount(event)}
                  status={tab === 'past' ? getEventStatus(event) : null}
                  hideOrganization
                />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {org.members?.length > 0 && (
        <section className="mt-10">
          <h2 className="text-title-md text-ink mb-4">{t('org.team')}</h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {org.members.map((m) => (
              <li key={m.userId}>
                <Link to={`/profile/${m.userId}`} className="card card-interactive flex items-center gap-3 p-3">
                  <span className="w-10 h-10 rounded-full bg-primary-soft text-primary flex items-center justify-center text-label shrink-0">
                    {m.name?.charAt(0)}
                    {m.surname?.charAt(0)}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-label text-ink truncate">
                      {m.name} {m.surname}
                    </span>
                    <span className="block text-caption text-ink-muted">{t(`org.roles.${m.role}`)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

export default OrganizationProfile;
