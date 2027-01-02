import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiAlertCircle } from 'react-icons/fi';
import api from '../services/api';
import AuthCard from '../components/AuthCard';
import CodeInput from '../components/CodeInput';
import { apiErrorMessage } from '../utils/apiError';

// /forgot-password: önce e-posta yazılır ve kod gider, sonra aynı sayfada kod ve yeni şifre girilir
const ForgotPassword = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState(null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const handleSend = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await api.auth.forgotPassword(email.trim());
      setCode('');
      setSentTo(email.trim());
    } catch (err) {
      setError(apiErrorMessage(err, 'resetPassword.sendFailed'));
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (password !== confirm) {
      setError(t('auth.register.passwordMismatch'));
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await api.auth.resetPassword(sentTo, code, password);
      // Bu cihazdaki eski oturum da kapandı
      api.auth.logout();
      navigate('/login', { replace: true, state: { messageKey: 'resetPassword.done' } });
    } catch (err) {
      setError(apiErrorMessage(err, 'resetPassword.failed'));
      setBusy(false);
    }
  };

  const errorBox = error && (
    <div className="alert alert-danger" role="alert">
      <FiAlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
      {error}
    </div>
  );

  if (sentTo) {
    return (
      <AuthCard title={t('resetPassword.title')} subtitle={t('resetPassword.sent', { email: sentTo })}>
        <form onSubmit={handleSave} className="space-y-5">
          {errorBox}
          <CodeInput id="code" value={code} onChange={setCode} />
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
          <button type="submit" disabled={busy} className="btn btn-primary w-full">
            {busy ? t('common.saving') : t('resetPassword.save')}
          </button>
        </form>
        <p className="mt-6 text-center">
          <button
            type="button"
            className="link"
            onClick={() => {
              setError(null);
              setSentTo(null);
            }}
          >
            {t('resetPassword.newCode')}
          </button>
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t('resetPassword.forgotTitle')} subtitle={t('resetPassword.forgotSubtitle')}>
      <form onSubmit={handleSend} className="space-y-5">
        {errorBox}
        <div>
          <label htmlFor="email" className="field-label">
            {t('auth.email')}
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input"
          />
        </div>
        <button type="submit" disabled={busy} className="btn btn-primary w-full">
          {busy ? t('resetPassword.sending') : t('resetPassword.sendCode')}
        </button>
      </form>
      <p className="mt-6 text-center">
        <Link to="/login" className="link">
          {t('resetPassword.backToLogin')}
        </Link>
      </p>
    </AuthCard>
  );
};

export default ForgotPassword;
