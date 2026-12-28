import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { FiAlertCircle, FiCheck, FiCheckCircle, FiClock, FiEdit2, FiX } from 'react-icons/fi';
import api from '../../services/api';
import OrgAvatar from './OrgAvatar';
import { apiErrorMessage } from '../../utils/apiError';
import { clearMyOrganizationsCache, formatOrgLocation, getOrgType } from '../../utils/organizations';
import { formatLongDate } from '../../utils/status';

// Kuruluşlar sayfasının en üstündeki "onay bekleyenler" bölümü. Kullanıcı kendi başvurularını,
// platform yöneticisi tüm başvuruları, kanıt bilgilerini ve karar düğmelerini görür. Reddedilen
// başvuru gerekçesiyle birlikte sahibinde kalır. Başvuru yoksa bölüm hiç görünmez.
const PendingOrganizations = ({ onApproved }) => {
  const { t } = useTranslation();
  const [items, setItems] = useState([]);
  const [canApprove, setCanApprove] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [rejecting, setRejecting] = useState(null); // { id, reason }: açık ret formu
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
      setBusyId(org.organizationId);
      await api.organization.approve(org.slug);
      clearMyOrganizationsCache();
      setItems((prev) => prev.filter((o) => o.organizationId !== org.organizationId));
      toast.success(t('orgs.pending.approved', { name: org.name }));
      onApproved();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'orgs.pending.approveFailed'));
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (e, org) => {
    e.preventDefault();
    const reason = rejecting.reason.trim();
    if (!reason) return;
    try {
      setBusyId(org.organizationId);
      await api.organization.reject(org.slug, reason);
      clearMyOrganizationsCache();
      // Yönetici kendi başvurusunu reddettiyse gerekçesiyle listede kalır
      setItems((prev) =>
        prev
          .filter((o) => o.organizationId !== org.organizationId || o.isMine)
          .map((o) => (o.organizationId === org.organizationId ? { ...o, isRejected: true, rejectionReason: reason } : o))
      );
      setRejecting(null);
      toast.success(t('orgs.pending.rejected', { name: org.name }));
    } catch (err) {
      toast.error(apiErrorMessage(err, 'orgs.pending.rejectFailed'));
    } finally {
      setBusyId(null);
    }
  };

  const handleSendOfficialEmail = async (org) => {
    try {
      setBusyId(org.organizationId);
      await api.organization.sendOfficialEmail(org.slug);
      toast.success(t('verifyEmail.sent', { email: org.officialEmail }));
    } catch (err) {
      toast.error(apiErrorMessage(err, 'verifyEmail.sendFailed'));
    } finally {
      setBusyId(null);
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
            {org.isRejected ? (
              <span className="badge bg-warning-bg text-warning">{t('org.rejected')}</span>
            ) : canApprove ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn btn-danger-ghost btn-sm"
                  disabled={busyId !== null}
                  aria-expanded={rejecting?.id === org.organizationId}
                  onClick={() => setRejecting({ id: org.organizationId, reason: '' })}
                >
                  <FiX size={16} aria-hidden="true" />
                  {t('orgs.pending.reject')}
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={busyId !== null}
                  onClick={() => handleApprove(org)}
                >
                  <FiCheck size={16} aria-hidden="true" />
                  {t('orgs.pending.approve')}
                </button>
              </div>
            ) : (
              <span className="badge bg-warning-bg text-warning">{t('org.pending')}</span>
            )}

            {org.isRejected && (
              <div className="w-full rounded-xl border border-line p-3 text-body-sm">
                <p className="whitespace-pre-line break-words text-ink">
                  {t('orgs.pending.reason', { reason: org.rejectionReason })}
                </p>
                <Link to={`/org/${org.slug}/edit`} className="btn btn-secondary btn-sm mt-3">
                  <FiEdit2 size={16} aria-hidden="true" />
                  {t('orgs.pending.fix')}
                </Link>
              </div>
            )}

            {canApprove && !org.isRejected && (
              <div className="w-full space-y-1 rounded-xl border border-line p-3 text-body-sm text-ink">
                <p className="whitespace-pre-line break-words">{org.applicationNote || t('orgs.pending.noNote')}</p>
                {org.website && (
                  <a href={org.website} target="_blank" rel="noopener noreferrer nofollow" className="link block break-all">
                    {org.website}
                  </a>
                )}
              </div>
            )}

            {org.officialEmail && (
              <p className="flex w-full flex-wrap items-center gap-x-2 gap-y-1 text-body-sm text-ink-muted">
                {org.officialEmailVerified ? (
                  <FiCheckCircle size={16} className="text-forest-700" aria-hidden="true" />
                ) : (
                  <FiAlertCircle size={16} className="text-warning" aria-hidden="true" />
                )}
                <span className="break-all">
                  {t(org.officialEmailVerified ? 'orgs.pending.emailVerified' : 'orgs.pending.emailUnverified', {
                    email: org.officialEmail,
                  })}
                </span>
                {org.isMine && !org.officialEmailVerified && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={busyId !== null}
                    onClick={() => handleSendOfficialEmail(org)}
                  >
                    {t('verifyEmail.resend')}
                  </button>
                )}
              </p>
            )}

            {rejecting?.id === org.organizationId && (
              <form onSubmit={(e) => handleReject(e, org)} className="w-full">
                <label htmlFor="reject-reason" className="field-label">
                  {t('orgs.pending.reasonLabel')}
                </label>
                <textarea
                  id="reject-reason"
                  rows={3}
                  maxLength={500}
                  required
                  autoFocus
                  value={rejecting.reason}
                  onChange={(e) => setRejecting({ id: org.organizationId, reason: e.target.value })}
                  className="input h-auto py-2"
                />
                <div className="mt-2 flex justify-end gap-2">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRejecting(null)}>
                    {t('common.cancel')}
                  </button>
                  <button type="submit" className="btn btn-danger-ghost btn-sm" disabled={busyId !== null || !rejecting.reason.trim()}>
                    {t('orgs.pending.rejectSubmit')}
                  </button>
                </div>
              </form>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
};

export default PendingOrganizations;
