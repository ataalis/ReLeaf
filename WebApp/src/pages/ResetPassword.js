import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiAlertCircle } from 'react-icons/fi';
import api from '../services/api';
import AuthCard from '../components/AuthCard';
import { apiErrorMessage } from '../utils/apiError';

// /reset-password?token=...: e-postadaki bağlantıyla yeni şifre belirler
const ResetPassword = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(token ? null : t('apiErrors.EMAIL_LINK_INVALID'));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirm) {
      setError(t('auth.register.passwordMismatch'));
      return;
    }
    setError(null);
    try {
      setSaving(true);
      await api.auth.resetPassword(token, password);
      // Bu cihazdaki eski oturum da kapandı
      api.auth.logout();
      navigate('/login', { replace: true, state: { messageKey: 'resetPassword.done' } });
    } catch (err) {
      setError(apiErrorMessage(err, 'resetPassword.failed'));
      setSaving(false);
    }
  };

  return (
    <AuthCard title={t('resetPassword.title')}>
      {error && (
        <div className="alert alert-danger mb-5" role="alert">
          <FiAlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          {error}
        </div>
      )}
      {token && (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="newPassword" className="field-label">
              {t('account.newPassword')}
            </label>
            <input
              id="newPassword"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={100}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
            />
          </div>
          <div>
            <label htmlFor="confirmPassword" className="field-label">
              {t('account.confirmNewPassword')}
            </label>
            <input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="input"
            />
          </div>
          <button type="submit" disabled={saving} className="btn btn-primary w-full">
            {saving ? t('common.saving') : t('resetPassword.save')}
          </button>
        </form>
      )}
      <p className="mt-6 text-center">
        <Link to="/forgot-password" className="link">
          {t('resetPassword.newLink')}
        </Link>
      </p>
    </AuthCard>
  );
};

export default ResetPassword;
