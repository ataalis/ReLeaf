import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { FiLock, FiMail, FiTrash2 } from 'react-icons/fi';
import { authService, userService } from '../../services/api';
import { useTranslation } from 'react-i18next';
import CodeInput from '../CodeInput';
import ConfirmDialog from '../ui/ConfirmDialog';
import { apiErrorMessage as errorMessage } from '../../utils/apiError';

// Şifre ve e-posta değiştirme, hesabı silme. Yalnızca kişinin kendi profilinde görünür.
const ProfileAccountSettings = ({ userId }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [emailForm, setEmailForm] = useState({ newEmail: '', password: '' });
  const [sendingEmail, setSendingEmail] = useState(false);
  // Kodun gittiği yeni adres; doluysa kod sorulur
  const [pendingEmail, setPendingEmail] = useState(null);
  const [emailCode, setEmailCode] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setPasswords((prev) => ({ ...prev, [name]: value }));
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwords.newPassword.length < 8) {
      toast.error(t('account.passwordTooShort'));
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error(t('account.passwordMismatch'));
      return;
    }
    setSaving(true);
    try {
      const res = await userService.changePassword(userId, passwords);
      authService.updateToken(res.data.token);
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success(t('account.passwordChanged'));
    } catch (err) {
      toast.error(errorMessage(err, 'account.passwordFailed'));
    } finally {
      setSaving(false);
    }
  };

  const handleEmailChange = (e) => {
    const { name, value } = e.target;
    setEmailForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setSendingEmail(true);
    try {
      await authService.changeEmail(emailForm.newEmail.trim(), emailForm.password);
      setPendingEmail(emailForm.newEmail.trim());
      setEmailCode('');
      setEmailForm({ newEmail: '', password: '' });
    } catch (err) {
      toast.error(errorMessage(err, 'account.emailFailed'));
    } finally {
      setSendingEmail(false);
    }
  };

  const handleEmailConfirm = async (e) => {
    e.preventDefault();
    setSendingEmail(true);
    try {
      const res = await authService.confirmEmailChange(emailCode);
      authService.updateCurrentUser({ email: res.data.email, emailVerified: true });
      setPendingEmail(null);
      toast.success(t('account.emailChanged', { email: res.data.email }));
    } catch (err) {
      toast.error(errorMessage(err, 'account.emailFailed'));
    } finally {
      setSendingEmail(false);
    }
  };

  const handleDelete = async () => {
    setConfirmDelete(false);
    try {
      await userService.deleteAccount(userId);
      authService.logout();
      toast.success(t('account.deleted'));
      navigate('/');
    } catch (err) {
      toast.error(errorMessage(err, 'account.deleteFailed'));
    }
  };

  return (
    <div className="space-y-8 max-w-md">
      <section>
        <h3 className="text-title-sm text-ink flex items-center gap-2 mb-3">
          <FiLock size={18} aria-hidden="true" /> {t('account.changePasswordTitle')}
        </h3>
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          {[
            { name: 'currentPassword', label: t('account.currentPassword'), autoComplete: 'current-password' },
            { name: 'newPassword', label: t('account.newPassword'), autoComplete: 'new-password' },
            { name: 'confirmPassword', label: t('account.confirmNewPassword'), autoComplete: 'new-password' },
          ].map(({ name, label, autoComplete }) => (
            <div key={name}>
              <label htmlFor={name} className="field-label">{label}</label>
              <input
                type="password"
                id={name}
                name={name}
                value={passwords[name]}
                onChange={handleChange}
                autoComplete={autoComplete}
                className="input"
                required
              />
            </div>
          ))}
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? t('common.saving') : t('account.changePassword')}
          </button>
        </form>
      </section>

      <section className="border-t border-line pt-6">
        <h3 className="text-title-sm text-ink flex items-center gap-2 mb-2">
          <FiMail size={18} aria-hidden="true" /> {t('account.changeEmailTitle')}
        </h3>
        <p className="text-body-sm text-ink-muted mb-3">
          {pendingEmail ? t('verifyEmail.enterCode', { email: pendingEmail }) : t('account.changeEmailHint')}
        </p>
        {pendingEmail ? (
          <form onSubmit={handleEmailConfirm} className="space-y-4">
            <CodeInput id="emailCode" value={emailCode} onChange={setEmailCode} />
            <div className="flex items-center gap-4">
              <button type="submit" className="btn btn-primary" disabled={sendingEmail}>
                {t('verifyEmail.submit')}
              </button>
              <button type="button" className="link" onClick={() => setPendingEmail(null)}>
                {t('common.cancel')}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleEmailSubmit} className="space-y-4">
            <div>
              <label htmlFor="newEmail" className="field-label">{t('account.newEmail')}</label>
              <input
                type="email"
                id="newEmail"
                name="newEmail"
                value={emailForm.newEmail}
                onChange={handleEmailChange}
                autoComplete="email"
                maxLength={50}
                className="input"
                required
              />
            </div>
            <div>
              <label htmlFor="emailPassword" className="field-label">{t('account.currentPassword')}</label>
              <input
                type="password"
                id="emailPassword"
                name="password"
                value={emailForm.password}
                onChange={handleEmailChange}
                autoComplete="current-password"
                className="input"
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={sendingEmail}>
              {sendingEmail ? t('common.saving') : t('account.sendEmailCode')}
            </button>
          </form>
        )}
      </section>

      <section className="border-t border-line pt-6">
        <h3 className="text-title-sm text-ink flex items-center gap-2 mb-2">
          <FiTrash2 size={18} aria-hidden="true" /> {t('account.deleteTitle')}
        </h3>
        <p className="text-body-sm text-ink-muted mb-3">
          {t('account.deleteHint')}
        </p>
        <button type="button" className="btn btn-danger-ghost" onClick={() => setConfirmDelete(true)}>
          {t('account.deleteButton')}
        </button>
      </section>

      <ConfirmDialog
        open={confirmDelete}
        title={t('account.confirmTitle')}
        message={t('account.confirmMessage')}
        confirmLabel={t('account.confirmYes')}
        danger
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
};

export default ProfileAccountSettings;
