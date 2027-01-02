import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiMail } from 'react-icons/fi';
import { authService, userService } from '../services/api';

// E-postasını doğrulamamış kullanıcıya her sayfanın üstünde görünen uyarı
const EmailVerificationBanner = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const { pathname } = location;
  const [email, setEmail] = useState(null);

  // Doğrulanana kadar her sayfa geçişinde bakılır: kod telefonda ya da başka sekmede girilmiş olabilir
  useEffect(() => {
    const user = authService.getCurrentUser();
    if (!user || !authService.isAuthenticated() || user.emailVerified) {
      setEmail(null);
      return undefined;
    }
    let active = true;
    userService
      .getUserProfile(user.userId)
      .then((res) => {
        if (!active) return;
        if (res.data.emailVerified) authService.updateCurrentUser({ emailVerified: true });
        setEmail(res.data.emailVerified ? null : res.data.email);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  // Doğrulama sayfası oturumdaki bilgiyi güncelleyince uyarı hemen kalkar
  useEffect(() => {
    const hideIfVerified = () => {
      if (authService.getCurrentUser()?.emailVerified) setEmail(null);
    };
    window.addEventListener('releaf:user-updated', hideIfVerified);
    return () => window.removeEventListener('releaf:user-updated', hideIfVerified);
  }, []);

  if (!email || pathname === '/verify-email') return null;

  return (
    <div className="bg-warning-bg text-warning" role="status">
      <div className="max-w-content mx-auto px-4 lg:px-6 py-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-body-sm">
        <p className="flex items-center gap-2">
          <FiMail size={16} className="shrink-0" aria-hidden="true" />
          {t('verifyEmail.banner', { email })}
        </p>
        <Link to="/verify-email" state={{ from: location }} className="font-semibold underline underline-offset-2">
          {t('verifyEmail.enterCodeLink')}
        </Link>
      </div>
    </div>
  );
};

export default EmailVerificationBanner;
