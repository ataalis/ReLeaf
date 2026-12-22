import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiAlertCircle, FiCheckCircle } from 'react-icons/fi';
import api from '../services/api';
import AuthCard from '../components/AuthCard';
import { apiErrorMessage } from '../utils/apiError';

// /forgot-password: şifre sıfırlama bağlantısı ister
const ForgotPassword = () => {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      setSending(true);
      await api.auth.forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(apiErrorMessage(err, 'resetPassword.sendFailed'));
    } finally {
      setSending(false);
    }
  };

  return (
    <AuthCard title={t('resetPassword.forgotTitle')} subtitle={t('resetPassword.forgotSubtitle')}>
      {sent ? (
        <div className="alert alert-success" role="status">
          <FiCheckCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          {t('resetPassword.sent', { email: email.trim() })}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="alert alert-danger" role="alert">
              <FiAlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
              {error}
            </div>
          )}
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
          <button type="submit" disabled={sending} className="btn btn-primary w-full">
            {sending ? t('resetPassword.sending') : t('resetPassword.sendLink')}
          </button>
        </form>
      )}
      <p className="mt-6 text-center">
        <Link to="/login" className="link">
          {t('resetPassword.backToLogin')}
        </Link>
      </p>
    </AuthCard>
  );
};

export default ForgotPassword;
