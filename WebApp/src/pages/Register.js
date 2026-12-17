import React, { useState } from 'react';
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { FiEye, FiEyeOff, FiArrowLeft, FiAlertCircle } from 'react-icons/fi';
import api from '../services/api';

const Register = () => {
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
      setError('Şifreler eşleşmiyor.');
      return;
    }

    // Şifre uzunluğu kontrolü
    if (formData.password.length < 6) {
      setError('Şifreniz en az 6 karakter olmalıdır.');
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
      
      // Kayıt başarılı, login sayfasına yönlendir
      navigate('/login', { 
        state: { 
          message: 'Kayıt işleminiz başarıyla tamamlandı. Lütfen giriş yapın.',
          // Kayda bir etkinlik sayfasından gelindiyse girişten sonra oraya dönülür
          from: location.state?.from,
        } 
      });
    } catch (err) {
      setError(
        err.response?.data?.message || 
        'Kayıt işlemi sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyin.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Zaten giriş yapmış kullanıcıya kayıt formunu gösterme
  if (api.auth.isAuthenticated()) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="flex min-h-screen bg-canvas">
      <div className="flex-1 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <h2 className="mt-6 text-center text-title-lg text-ink">
            reLeaf'e kayıt ol
          </h2>
          <p className="mt-2 text-center text-body text-ink-muted">
            Hesabınız var mı?{' '}
            <Link to="/login" state={{ from: location.state?.from }} className="link">
              Giriş yap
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
                  Adınız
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
                  Soyadınız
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
                  E-posta adresiniz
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
                  Şifre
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
                    aria-label={passwordVisible ? 'Şifreyi gizle' : 'Şifreyi göster'}
                  >
                    {passwordVisible ? <FiEyeOff size={20} aria-hidden="true" /> : <FiEye size={20} aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="confirmPassword" className="field-label">
                  Şifre tekrarı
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
                  {loading ? 'Kaydediliyor…' : 'Kayıt ol'}
                </button>
              </div>
            </form>

            <div className="mt-6 pt-6 border-t border-line text-center">
              <Link to="/" className="btn btn-ghost btn-sm">
                <FiArrowLeft size={16} aria-hidden="true" />
                Ana sayfaya dön
              </Link>
            </div>
          </div>
        </div>
      </div>
      <div className="hidden lg:block relative w-0 flex-1">
        <img
          className="absolute inset-0 h-full w-full object-cover"
          src="/assets/images/register-bg.jpg"
          alt="Ağaçlar ve doğa"
        />
      </div>
    </div>
  );
};

export default Register; 