import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiMenu, FiX, FiLogOut } from 'react-icons/fi';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from './ui/LanguageSwitcher';
import api from '../services/api';
import Logo from './ui/Logo';
import { resolveMediaUrl } from '../utils/media';

const Navbar = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const linksRef = useRef(null);
  const [indicator, setIndicator] = useState(null);

  // Sayfa kaydırılınca menü incelir ve arkası buzlu cama döner
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Rota değişince menü kapanır
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    // Kullanıcı durumu değiştiğinde güncelle
    const checkAuth = () => {
      const authenticated = api.auth.isAuthenticated();
      setIsAuthenticated(authenticated);
      
      if (authenticated) {
        const currentUser = api.auth.getCurrentUser();
        setUser(currentUser);
      } else {
        setUser(null);
      }
    };

    checkAuth();
    // Sayfa yenilendiğinde kullanıcı durumunu kontrol et
    window.addEventListener('storage', checkAuth);
    window.addEventListener('releaf:user-updated', checkAuth);
    
    return () => {
      window.removeEventListener('storage', checkAuth);
      window.removeEventListener('releaf:user-updated', checkAuth);
    };
  }, [location.pathname]);

  const handleLogout = () => {
    api.auth.logout();
    setIsAuthenticated(false);
    setUser(null);
    setMobileMenuOpen(false);
    window.location.href = '/login';
  };

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  const navItems = [
    { to: '/', label: t('nav.home') },
    { to: '/etkinlikler', label: t('nav.events') },
    { to: '/organizations', label: t('nav.organizations') },
    { to: '/blog', label: t('nav.news') },
    { to: '/hakkimizda', label: t('nav.about') },
    ...(isAuthenticated ? [{ to: '/dashboard', label: t('nav.myEvents') }] : []),
  ];

  const isActive = (to) => (to === '/' ? location.pathname === '/' : location.pathname.startsWith(to));

  // Aktif sekmenin altındaki çizgi sekmeler arasında kayar
  useLayoutEffect(() => {
    const measure = () => {
      const active = linksRef.current?.querySelector('[aria-current="page"]');
      setIndicator(active ? { left: active.offsetLeft, width: active.offsetWidth } : null);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [location.pathname, isAuthenticated, t]);

  // Girişte profileImageUrl, profil sayfasında profileImage gelir; varsayılan görselde baş harfler gösterilir
  const photoPath = user?.profilePicture || user?.profileImage || user?.profileImageUrl;
  const photoUrl = photoPath && !photoPath.endsWith('default-profile.png') ? resolveMediaUrl(photoPath) : null;

  const Avatar = ({ size }) => (
    <div
      className={`${size} rounded-full bg-primary-soft text-primary flex items-center justify-center overflow-hidden shrink-0`}
    >
      {photoUrl ? (
        <img src={photoUrl} alt="" className="w-full h-full object-cover" />
      ) : (
        <span className="text-label">
          {user?.name?.charAt(0)}
          {user?.surname?.charAt(0)}
        </span>
      )}
    </div>
  );

  return (
    <nav
      className={`sticky top-0 z-[1100] border-b transition-[background-color,box-shadow,border-color] duration-300 ${
        scrolled
          ? 'bg-surface/85 backdrop-blur-md border-line/70 shadow-card'
          : 'bg-surface border-line'
      }`}
    >
      <div className="max-w-content mx-auto px-4 lg:px-6">
        <div className={`flex justify-between transition-[height] duration-300 ${scrolled ? 'h-14' : 'h-16'}`}>
          <div className="flex items-center gap-6">
            <Link to="/" className="logo-link flex items-center gap-2 text-primary text-title-md font-bold">
              <Logo className={`transition-[width,height] duration-300 ${scrolled ? 'w-7 h-7' : 'w-8 h-8'}`} />
              reLeaf
            </Link>
            <div ref={linksRef} className="relative hidden sm:flex sm:items-center sm:gap-1">
              {indicator && (
                <span
                  aria-hidden="true"
                  className="nav-indicator absolute bottom-0.5 h-0.5 rounded-full bg-primary"
                  style={{ left: indicator.left + 12, width: Math.max(indicator.width - 24, 0) }}
                />
              )}
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`nav-link ${isActive(item.to) ? 'nav-link-active' : ''}`}
                  aria-current={isActive(item.to) ? 'page' : undefined}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="hidden sm:flex sm:items-center sm:gap-2">
            <LanguageSwitcher />
            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <Link
                  to={`/profile/${user?.userId}`}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-label text-ink hover:bg-forest-50 hover:text-primary"
                >
                  <Avatar size="w-8 h-8" />
                  <span>{user?.name || t('common.user')}</span>
                </Link>
                <button onClick={handleLogout} className="btn btn-ghost btn-sm text-ink-muted">
                  <FiLogOut size={16} aria-hidden="true" />
                  {t('nav.logoutShort')}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="btn btn-ghost btn-sm">
                  {t('nav.login')}
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  {t('nav.register')}
                </Link>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 sm:hidden">
            <LanguageSwitcher />
            <button
              onClick={toggleMobileMenu}
              className="inline-flex items-center justify-center w-11 h-11 rounded-lg text-ink hover:text-primary hover:bg-forest-50"
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
            >
              {mobileMenuOpen ? <FiX size={24} aria-hidden="true" /> : <FiMenu size={24} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>

      <div
        className={`grid sm:hidden transition-[grid-template-rows] duration-300 ease-out ${
          mobileMenuOpen ? 'grid-rows-[1fr] border-t border-line' : 'grid-rows-[0fr]'
        }`}
        aria-hidden={!mobileMenuOpen}
        inert={mobileMenuOpen ? undefined : ''}
      >
      <div className="overflow-hidden">
        <div className="px-2 pt-2 pb-3 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={closeMobileMenu}
              className={`nav-link block text-body ${isActive(item.to) ? 'nav-link-active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="pt-4 pb-3 border-t border-line">
          {isAuthenticated ? (
            <div className="px-4 space-y-3">
              <div className="flex items-center gap-3">
                <Avatar size="w-10 h-10" />
                <div className="min-w-0">
                  <div className="text-title-sm text-ink truncate">
                    {user?.name} {user?.surname}
                  </div>
                  <div className="text-body-sm text-ink-muted truncate">{user?.email}</div>
                </div>
              </div>
              <div className="space-y-1">
                <Link to={`/profile/${user?.userId}`} onClick={closeMobileMenu} className="nav-link block text-body">
                  {t('nav.myProfile')}
                </Link>
                <button onClick={handleLogout} className="btn btn-danger-ghost w-full justify-start px-3">
                  <FiLogOut size={18} aria-hidden="true" />
                  {t('nav.logout')}
                </button>
              </div>
            </div>
          ) : (
            <div className="px-4 space-y-2">
              <Link to="/login" onClick={closeMobileMenu} className="btn btn-secondary w-full">
                {t('nav.login')}
              </Link>
              <Link to="/register" onClick={closeMobileMenu} className="btn btn-primary w-full">
                {t('nav.register')}
              </Link>
            </div>
          )}
        </div>
      </div>
      </div>
    </nav>
  );
};

export default Navbar;
