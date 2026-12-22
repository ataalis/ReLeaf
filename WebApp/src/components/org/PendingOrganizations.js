import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { FiCheck, FiClock } from 'react-icons/fi';
import api from '../../services/api';
import OrgAvatar from './OrgAvatar';
import { apiErrorMessage } from '../../utils/apiError';
import { clearMyOrganizationsCache, formatOrgLocation, getOrgType } from '../../utils/organizations';
import { formatLongDate } from '../../utils/status';

// Kuruluşlar sayfasının en üstündeki "onay bekleyenler" bölümü. Kullanıcı kendi başvurularını,
// platform yöneticisi tüm başvuruları ve "Onayla" düğmesini görür. Bekleyen yoksa hiç görünmez.
const PendingOrganizations = ({ onApproved }) => {
  const { t } = useTranslation();
  const [items, setItems] = useState([]);
  const [canApprove, setCanApprove] = useState(false);
  const [approvingId, setApprovingId] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    api.organization
      .pending()
      .then((res) => {
        if (!active) return;
        setItems(res.data.items);
        setCanApprove(res.data.canApprove);
      })
      .catch(() => active && setError(true));
    return () => {
      active = false;
    };
  }, []);

  const handleApprove = async (org) => {
    try {
      setApprovingId(org.organizationId);
      await api.organization.approve(org.slug);
      clearMyOrganizationsCache();
      setItems((prev) => prev.filter((o) => o.organizationId !== org.organizationId));
      toast.success(t('orgs.pending.approved', { name: org.name }));
      onApproved();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'orgs.pending.approveFailed'));
    } finally {
      setApprovingId(null);
    }
  };

  if (error) return <div className="alert alert-warning mb-6">{t('orgs.pending.loadFailed')}</div>;
  if (items.length === 0) return null;

  return (
    <section className="card p-5 mb-8" aria-labelledby="pending-orgs-title">
      <h2 id="pending-orgs-title" className="flex items-center gap-2 text-title-md text-ink">
        <FiClock size={20} className="text-warning" aria-hidden="true" />
        {canApprove ? t('orgs.pending.adminTitle') : t('orgs.pending.title')}
      </h2>
      <p className="mt-1 text-body-sm text-ink-muted">{canApprove ? t('orgs.pending.adminText') : t('orgs.pending.text')}</p>

      <ul className="mt-3 divide-y divide-line">
        {items.map((org) => (
          <li key={org.organizationId} className="flex flex-wrap items-center gap-3 py-3">
            <OrgAvatar org={org} />
            <div className="min-w-0 flex-1">
              <Link to={`/org/${org.slug}`} className="link block truncate text-label">
                {org.name}
              </Link>
              <p className="text-caption text-ink-muted">
                {[getOrgType(org.type).label, formatOrgLocation(org), formatLongDate(org.createdAt)].filter(Boolean).join(' · ')}
              </p>
              {canApprove && org.createdByName && (
                <p className="text-caption text-ink-muted">{t('orgs.pending.createdBy', { name: org.createdByName })}</p>
              )}
            </div>
            {canApprove ? (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={approvingId !== null}
                onClick={() => handleApprove(org)}
              >
                <FiCheck size={16} aria-hidden="true" />
                {t('orgs.pending.approve')}
              </button>
            ) : (
              <span className="badge bg-warning-bg text-warning">{t('org.pending')}</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
};

export default PendingOrganizations;
