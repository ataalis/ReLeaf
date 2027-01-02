import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { FiAlertCircle, FiCheckCircle } from 'react-icons/fi';
import api from '../services/api';
import AuthCard from '../components/AuthCard';
import CodeInput from '../components/CodeInput';
import { apiErrorMessage } from '../utils/apiError';

// /verify-email: kayıttan sonra ve üstteki uyarıdan gelinir; e-postaya giden kod girilir.
// Zorunlu değil, "Sonra" ile geçilir.
const VerifyEmail = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const user = api.auth.getCurrentUser();
  const signedIn = api.auth.isAuthenticated() && user;
  const [code, setCode] = useState('');
  const [verified, setVerified] = useState(Boolean(user?.emailVerified));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  // Kayda bir etkinlik sayfasından gelindiyse oraya dönülür
  const from = location.state?.from;
  const next = { to: from ? `${from.pathname}${from.search || ''}` : '/', state: from?.state };

  // Kayıt formu kaydırılmışken gelinirse kod alanı görünür kalsın
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const run = async (action, fallbackKey) => {
    setError(null);
    setBusy(true);
    try {
      await action();
    } catch (err) {
      setError(apiErrorMessage(err, fallbackKey));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    run(async () => {
      const res = await api.auth.verifyEmail(code);
      api.auth.updateCurrentUser({ email: res.data.email, emailVerified: true });
      setVerified(true);
    }, 'verifyEmail.failed');
  };

  const handleResend = () =>
    run(async () => {
      await api.auth.resendVerification();
      setCode('');
      toast.success(t('verifyEmail.codeSent', { email: user.email }));
    }, 'verifyEmail.sendFailed');

  if (!signedIn) {
    return (
      <AuthCard title={t('verifyEmail.title')} subtitle={t('verifyEmail.loginFirst')}>
        <Link to="/login" state={{ from: location }} className="btn btn-primary w-full">
          {t('auth.login.submit')}
        </Link>
      </AuthCard>
    );
  }

  if (verified) {
    return (
      <AuthCard title={t('verifyEmail.title')}>
        <div className="alert alert-success" role="status">
          <FiCheckCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          {t('verifyEmail.done', { email: user.email })}
        </div>
        <Link to={next.to} state={next.state} replace className="btn btn-primary w-full mt-6">
          {t('verifyEmail.continue')}
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t('verifyEmail.title')} subtitle={t('verifyEmail.enterCode', { email: user.email })}>
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="alert alert-danger" role="alert">
            <FiAlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            {error}
          </div>
        )}
        <CodeInput id="code" value={code} onChange={setCode} />
        <button type="submit" disabled={busy} className="btn btn-primary w-full">
          {t('verifyEmail.submit')}
        </button>
      </form>
      <div className="mt-6 flex items-center justify-between">
        <button type="button" className="link" onClick={handleResend} disabled={busy}>
          {t('verifyEmail.resendCode')}
        </button>
        <Link to={next.to} state={next.state} replace className="link">
          {t('verifyEmail.later')}
        </Link>
      </div>
    </AuthCard>
  );
};

export default VerifyEmail;
