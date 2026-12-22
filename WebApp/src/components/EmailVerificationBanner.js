import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { FiMail } from 'react-icons/fi';
import { authService, userService } from '../services/api';
import { apiErrorMessage } from '../utils/apiError';

// E-postasını doğrulamamış kullanıcıya her sayfanın üstünde görünen uyarı
const EmailVerificationBanner = () => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [email, setEmail] = useState(null);
  const [sending, setSending] = useState(false);

  // Doğrulanana kadar her sayfa geçişinde bakılır: bağlantı başka sekmede açılmış olabilir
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

  const handleResend = async () => {
    try {
      setSending(true);
      await authService.resendVerification();
      toast.success(t('verifyEmail.sent', { email }));
    } catch (err) {
      toast.error(apiErrorMessage(err, 'verifyEmail.sendFailed'));
    } finally {
      setSending(false);
    }
  };

  if (!email || pathname === '/verify-email') return null;

  return (
    <div className="bg-warning-bg text-warning" role="status">
      <div className="max-w-content mx-auto px-4 lg:px-6 py-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-body-sm">
        <p className="flex items-center gap-2">
          <FiMail size={16} className="shrink-0" aria-hidden="true" />
          {t('verifyEmail.banner', { email })}
        </p>
        <button type="button" className="font-semibold underline underline-offset-2" onClick={handleResend} disabled={sending}>
          {t('verifyEmail.resend')}
        </button>
      </div>
    </div>
  );
};

export default EmailVerificationBanner;
