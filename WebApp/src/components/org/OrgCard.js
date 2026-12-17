import React from 'react';
import { Link } from 'react-router-dom';
import { FiMapPin, FiCalendar } from 'react-icons/fi';
import { useTranslation } from 'react-i18next';
import OrgAvatar from './OrgAvatar';
import OrgTypeTag from './OrgTypeTag';
import VerifiedBadge from './VerifiedBadge';
import { formatOrgLocation } from '../../utils/organizations';

// Kuruluş dizinindeki kart
const OrgCard = ({ org }) => {
  const { t } = useTranslation();
  const location = formatOrgLocation(org);
  return (
    <Link
      to={`/org/${org.slug}`}
      className="card card-interactive group flex gap-4 p-4 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-forest-500"
    >
      <OrgAvatar org={org} />
      <div className="min-w-0 flex-1 space-y-1.5">
        <h3 className="flex items-center gap-1.5 text-title-sm text-ink group-hover:text-primary">
          <span className="truncate">{org.name}</span>
          {org.isVerified && <VerifiedBadge />}
        </h3>
        <OrgTypeTag type={org.type} />
        {location && (
          <p className="flex items-center gap-1.5 text-caption text-ink-muted">
            <FiMapPin size={14} aria-hidden="true" className="shrink-0" />
            <span className="truncate">{location}</span>
          </p>
        )}
        <p className="flex items-center gap-1.5 text-caption text-ink-muted">
          <FiCalendar size={14} aria-hidden="true" className="shrink-0" />
          {t('org.eventCount', { count: org.eventCount || 0 })}
          {org.upcomingEventCount > 0 && (
            <span className="text-primary"> · {t('org.upcomingCount', { count: org.upcomingEventCount })}</span>
          )}
        </p>
      </div>
    </Link>
  );
};

export default OrgCard;
