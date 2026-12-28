import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { FiArrowLeft, FiTrash2, FiUserPlus, FiUsers } from 'react-icons/fi';
import api from '../services/api';
import OrganizationForm from '../components/org/OrganizationForm';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { Skeleton } from '../components/ui/Skeleton';
import { apiErrorMessage } from '../utils/apiError';
import { clearMyOrganizationsCache } from '../utils/organizations';

// Kuruluş yöneticileri: sahipler yönetici ekler/çıkarır, herkes kendini çıkarabilir
const MembersSection = ({ org, currentUserId, onChanged }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isOwner = org.myRole === 'owner';
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('admin');
  const [adding, setAdding] = useState(false);
  const [toRemove, setToRemove] = useState(null);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      setAdding(true);
      await api.organization.addMember(org.slug, email.trim(), role);
      toast.success(t('orgMembers.added'));
      setEmail('');
      onChanged();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'orgMembers.addFailed'));
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = async () => {
    const member = toRemove;
    setToRemove(null);
    try {
      await api.organization.removeMember(org.slug, member.userId);
      clearMyOrganizationsCache();
      if (member.userId === currentUserId) {
        toast.success(t('orgMembers.left'));
        navigate(`/org/${org.slug}`);
        return;
      }
      toast.success(t('orgMembers.removed'));
      onChanged();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'orgMembers.removeFailed'));
    }
  };

  return (
    <section className="card p-5 sm:p-6 mt-6">
      <h2 className="text-title-md text-ink flex items-center gap-2">
        <FiUsers size={20} className="text-forest-700" aria-hidden="true" />
        {t('org.team')}
      </h2>
      <p className="mt-1 text-body-sm text-ink-muted">{t('orgMembers.hint')}</p>

      <ul className="mt-4 divide-y divide-line">
        {org.members.map((m) => {
          const isSelf = m.userId === currentUserId;
          return (
            <li key={m.userId} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="text-label text-ink truncate">
                  {m.name} {m.surname}
                  {isSelf && <span className="text-ink-muted"> ({t('orgMembers.you')})</span>}
                </p>
                <p className="text-caption text-ink-muted">{t(`org.roles.${m.role}`)}</p>
              </div>
              {(isOwner || isSelf) && (
                <button type="button" className="btn btn-danger-ghost btn-sm" onClick={() => setToRemove(m)}>
                  <FiTrash2 size={16} aria-hidden="true" />
                  {isSelf ? t('orgMembers.leave') : t('orgMembers.remove')}
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {isOwner && (
        <form onSubmit={handleAdd} className="mt-4 grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-3 items-end">
          <div>
            <label htmlFor="member-email" className="field-label">
              {t('orgMembers.email')}
            </label>
            <input
              id="member-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.org"
              className="input"
            />
          </div>
          <div>
            <label htmlFor="member-role" className="field-label">
              {t('orgMembers.role')}
            </label>
            <select id="member-role" value={role} onChange={(e) => setRole(e.target.value)} className="input">
              <option value="admin">{t('org.roles.admin')}</option>
              <option value="owner">{t('org.roles.owner')}</option>
            </select>
          </div>
          <button type="submit" disabled={adding} className="btn btn-primary">
            <FiUserPlus size={18} aria-hidden="true" />
            {t('orgMembers.add')}
          </button>
        </form>
      )}

      <ConfirmDialog
        open={!!toRemove}
        title={toRemove?.userId === currentUserId ? t('orgMembers.leaveTitle') : t('orgMembers.removeTitle')}
        message={
          toRemove?.userId === currentUserId
            ? t('orgMembers.leaveMessage', { org: org.name })
            : t('orgMembers.removeMessage', { name: `${toRemove?.name || ''} ${toRemove?.surname || ''}`.trim(), org: org.name })
        }
        confirmLabel={toRemove?.userId === currentUserId ? t('orgMembers.leave') : t('orgMembers.remove')}
        danger
        onConfirm={handleRemove}
        onCancel={() => setToRemove(null)}
      />
    </section>
  );
};

// Kuruluşu ya da başvurusunu kalıcı olarak kapatma (yalnızca sahipler)
const CloseSection = ({ org }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [closing, setClosing] = useState(false);

  const handleClose = async () => {
    setConfirming(false);
    try {
      setClosing(true);
      await api.organization.remove(org.slug);
      clearMyOrganizationsCache();
      toast.success(t('orgForm.closed'));
      navigate('/organizations');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'orgForm.closeFailed'));
      setClosing(false);
    }
  };

  return (
    <section className="card p-5 sm:p-6 mt-6">
      <h2 className="text-title-md text-ink">{t('orgForm.close')}</h2>
      <p className="mt-1 text-body-sm text-ink-muted">{t('orgForm.closeHint')}</p>
      <button type="button" disabled={closing} className="btn btn-danger-ghost mt-4 -ml-3" onClick={() => setConfirming(true)}>
        <FiTrash2 size={16} aria-hidden="true" />
        {t('orgForm.close')}
      </button>
      <ConfirmDialog
        open={confirming}
        title={t('orgForm.closeTitle')}
        message={t('orgForm.closeMessage', { org: org.name })}
        confirmLabel={t('orgForm.close')}
        danger
        onConfirm={handleClose}
        onCancel={() => setConfirming(false)}
      />
    </section>
  );
};

// /org/:slug/edit: kuruluş bilgileri ve yöneticiler
const EditOrganization = () => {
  const { t } = useTranslation();
  const { slug } = useParams();
  const navigate = useNavigate();
  const currentUser = api.auth.getCurrentUser();
  const [org, setOrg] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    api.organization
      .get(slug)
      .then((res) => setOrg(res.data))
      .catch(() => setError('org.notFound'));
  }, [slug]);

  useEffect(load, [load]);

  const handleSubmit = async (values) => {
    await api.organization.update(slug, values);
    clearMyOrganizationsCache();
    toast.success(t(org.isRejected ? 'orgForm.resubmitted' : 'orgForm.updated'));
    navigate(`/org/${slug}`);
  };

  if (error) {
    return (
      <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
        <div className="alert alert-warning">{t(error)}</div>
      </div>
    );
  }

  if (!org) {
    return (
      <div className="max-w-content mx-auto px-4 lg:px-6 py-8" role="status" aria-label={t('org.loading')}>
        <div className="max-w-3xl mx-auto card p-6 space-y-4">
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    );
  }

  if (!org.myRole) {
    return (
      <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
        <div className="alert alert-warning" role="alert">
          {t('orgForm.onlyManagers')}
        </div>
        <Link to={`/org/${slug}`} className="btn btn-ghost mt-4 -ml-3">
          <FiArrowLeft size={18} aria-hidden="true" />
          {t('orgForm.backToOrg')}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
      <div className="max-w-3xl mx-auto">
        <Link to={`/org/${slug}`} className="btn btn-ghost btn-sm -ml-3 mb-4">
          <FiArrowLeft size={16} aria-hidden="true" />
          {t('orgForm.backToOrg')}
        </Link>
        <h1 className="text-title-lg text-ink mb-6">{t('orgForm.editTitle')}</h1>
        {org.isRejected && (
          <div className="alert alert-warning mb-6">
            <div>
              <p className="text-label">{t('orgForm.rejectedTitle')}</p>
              <p className="mt-1 whitespace-pre-line break-words">{org.rejectionReason}</p>
            </div>
          </div>
        )}
        <div className="card p-5 sm:p-6">
          <OrganizationForm
            initialValues={{
              name: org.name,
              type: org.type,
              description: org.description || '',
              website: org.website || '',
              countryCode: org.countryCode || '',
              city: org.city || '',
              applicationNote: org.applicationNote || '',
              officialEmail: org.officialEmail || '',
            }}
            noteRequired={!org.isVerified}
            submitLabel={t(org.isRejected ? 'orgForm.resubmit' : 'editEvent.submit')}
            submittingLabel={t('common.saving')}
            onSubmit={handleSubmit}
            onCancel={() => navigate(`/org/${slug}`)}
          />
          {org.isVerified && <p className="mt-4 text-caption text-ink-muted">{t('orgForm.changeUnverifies')}</p>}
        </div>
        <MembersSection org={org} currentUserId={currentUser?.userId} onChanged={load} />
        {org.myRole === 'owner' && <CloseSection org={org} />}
      </div>
    </div>
  );
};

export default EditOrganization;
