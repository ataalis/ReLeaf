import React, { useState } from 'react';
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { FiEye, FiEyeOff, FiArrowLeft, FiAlertCircle } from 'react-icons/fi';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import { apiErrorMessage } from '../utils/apiError';

const Register = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [formData, setFormData] = useState({
    name: '',
    surname: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);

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

    // Şifre kontrolü
    if (formData.password !== formData.confirmPassword) {
      setError(t('auth.register.passwordMismatch'));
      return;
    }

    // Şifre uzunluğu kontrolü
    if (formData.password.length < 8) {
      setError(t('auth.register.passwordTooShort'));
      return;
    }

    try {
      setLoading(true);

      // API isteği için kullanılacak veri
      const userData = {
        name: formData.name,
        surname: formData.surname,
        email: formData.email,
        password: formData.password
      };

      // Mock yerine gerçek API kullanımı
      await api.auth.register(userData);
      
      // Kayda bir etkinlik sayfasından gelindiyse sonunda oraya dönülür
      const from = location.state?.from;
      try {
        await api.auth.login(userData.email, userData.password, true);
      } catch {
        // Hesap açıldı, yalnızca giriş yapılamadı; yeniden kayıt denenmesin
        navigate('/login', { state: { messageKey: 'auth.register.success', from } });
        return;
      }
      navigate('/verify-email', { replace: true, state: { from } });
    } catch (err) {
      setError(apiErrorMessage(err, 'auth.register.failed'));
    } finally {
      setLoading(false);
    }
  };

  // Zaten giriş yapmış kullanıcıya kayıt formunu gösterme
  if (api.auth.isAuthenticated() && !loading) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="flex min-h-screen bg-canvas">
      <div className="flex-1 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <h2 className="mt-6 text-center text-title-lg text-ink">
            {t('auth.register.title')}
          </h2>
          <p className="mt-2 text-center text-body text-ink-muted">
            {t('auth.register.haveAccount')}{' '}
            <Link to="/login" state={{ from: location.state?.from }} className="link">
              {t('auth.login.submit')}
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

            <form className="space-y-5" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="name" className="field-label">
                  {t('auth.firstName')}
                </label>
                <div>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    className="input"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="surname" className="field-label">
                  {t('auth.lastName')}
                </label>
                <div>
                  <input
                    id="surname"
                    name="surname"
                    type="text"
                    required
                    value={formData.surname}
                    onChange={handleChange}
                    className="input"
                  />
                </div>
              </div>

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
                    autoComplete="new-password"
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

              <div>
                <label htmlFor="confirmPassword" className="field-label">
                  {t('auth.confirmPassword')}
                </label>
                <div>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    className="input"
                  />
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-primary w-full"
                >
                  {loading ? t('auth.register.submitting') : t('auth.register.submit')}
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
          src="/assets/images/register-bg.jpg"
          alt={t('auth.registerBgAlt')}
        />
      </div>
    </div>
  );
};

export default Register; 