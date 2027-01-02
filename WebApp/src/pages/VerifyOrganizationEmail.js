import React, { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiAlertCircle, FiCheckCircle } from 'react-icons/fi';
import api from '../services/api';
import AuthCard from '../components/AuthCard';
import { apiErrorMessage } from '../utils/apiError';

// /verify-organization?token=...: kuruluşun kurumsal adresini e-postadaki bağlantıyla onaylar.
// Bağlantının ait olduğu hesapla giriş yapılmış olmalı; değilse önce girişe yönlendirir.
const VerifyOrganizationEmail = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const signedIn = api.auth.isAuthenticated();
  const [email, setEmail] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!signedIn) return undefined;
    let active = true;
    api.organization
      .verifyOfficialEmail(token)
      .then((res) => active && setEmail(res.data.email))
      .catch((err) => active && setError(apiErrorMessage(err, 'verifyEmail.failed')));
    return () => {
      active = false;
    };
  }, [token, signedIn]);

  if (!signedIn) {
    return (
      <AuthCard title={t('verifyEmail.title')} subtitle={t('verifyEmail.loginFirst')}>
        <Link to="/login" state={{ from: location }} className="btn btn-primary w-full">
          {t('auth.login.submit')}
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t('verifyEmail.title')}>
      {error ? (
        <div className="alert alert-danger" role="alert">
          <FiAlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          {error}
        </div>
      ) : email ? (
        <div className="alert alert-success" role="status">
          <FiCheckCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          {t('verifyEmail.done', { email })}
        </div>
      ) : (
        <p className="text-center text-body text-ink-muted" role="status">
          {t('verifyEmail.checking')}
        </p>
      )}
      <p className="mt-6 text-center">
        <Link to="/" className="link">
          {t('auth.backHome')}
        </Link>
      </p>
    </AuthCard>
  );
};

export default VerifyOrganizationEmail;
