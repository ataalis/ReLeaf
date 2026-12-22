import React, { useState, useEffect } from 'react';
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { FiEye, FiEyeOff, FiArrowLeft, FiAlertCircle, FiCheckCircle } from 'react-icons/fi';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import { apiErrorMessage } from '../utils/apiError';

const Login = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  // İşaretliyse oturum tarayıcı kapansa da kalır, değilse sekme kapanınca biter
  const [remember, setRemember] = useState(true);

  // Eğer location.state içinde mesaj varsa (kayıt başarılı mesajı gibi)
  useEffect(() => {
    if (location.state?.messageKey || location.state?.message) {
      setSuccessMessage(location.state.messageKey ? t(location.state.messageKey) : location.state.message);
      // URL'den state'i temizle
      window.history.replaceState({}, document.title);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    try {
      setLoading(true);
      
      await api.auth.login(formData.email, formData.password, remember);

      // Giriş sayfasına korumalı bir sayfadan gelindiyse oraya, değilse ana sayfaya dön
      const from = location.state?.from;
      if (from) {
        navigate(`${from.pathname}${from.search || ''}`, { replace: true, state: from.state });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      setError(apiErrorMessage(err, 'auth.login.failed'));
    } finally {
      setLoading(false);
    }
  };

  // Zaten giriş yapmış kullanıcıya formu gösterme
  if (api.auth.isAuthenticated() && !loading) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="flex min-h-screen bg-canvas">
      <div className="flex-1 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <h2 className="mt-6 text-center text-title-lg text-ink">
            {t('auth.login.title')}
          </h2>
          <p className="mt-2 text-center text-body text-ink-muted">
            {t('auth.login.noAccount')}{' '}
            <Link to="/register" state={{ from: location.state?.from }} className="link">
              {t('auth.login.registerFree')}
            </Link>
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="card py-8 px-5 sm:px-10">
            {error && (
              <div className="alert alert-danger mb-4" role="alert">
                <FiAlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                {error}
              </div>
            )}

            {successMessage && (
              <div className="alert alert-success mb-4" role="status">
                <FiCheckCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                {successMessage}
              </div>
            )}

            <form className="space-y-5" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="email" className="field-label">
                  {t('auth.email')}
                </label>
                <div>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    className="input"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="field-label">
                  {t('auth.password')}
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={passwordVisible ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={formData.password}
                    onChange={handleChange}
                    className="input pr-12"
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 w-12 flex items-center justify-center text-ink-muted hover:text-primary"
                    onClick={() => setPasswordVisible(!passwordVisible)}
                    aria-label={passwordVisible ? t('auth.hidePassword') : t('auth.showPassword')}
                  >
                    {passwordVisible ? <FiEyeOff size={20} aria-hidden="true" /> : <FiEye size={20} aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-5 w-5 rounded border-line-strong accent-primary"
                />
                <label htmlFor="remember-me" className="ml-2 block text-body text-ink">
                  {t('auth.login.remember')}
                </label>
                <Link to="/forgot-password" className="link ml-auto text-body-sm">
                  {t('auth.login.forgot')}
                </Link>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-primary w-full"
                >
                  {loading ? t('auth.login.submitting') : t('auth.login.submit')}
                </button>
              </div>
            </form>

            <div className="mt-6 pt-6 border-t border-line text-center">
              <Link to="/" className="btn btn-ghost btn-sm">
                <FiArrowLeft size={16} aria-hidden="true" />
                {t('auth.backHome')}
              </Link>
            </div>
          </div>
        </div>
      </div>
      <div className="hidden lg:block relative w-0 flex-1">
        <img
          className="absolute inset-0 h-full w-full object-cover"
          src="/assets/images/login-bg.jpg"
          alt={t('auth.bgAlt')}
        />
      </div>
    </div>
  );
};

export default Login; 