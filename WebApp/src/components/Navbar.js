import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../services/api';

const Navbar = () => {
  const location = useLocation();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
    
    return () => {
      window.removeEventListener('storage', checkAuth);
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

  return (
    <nav className="bg-white shadow-md">
      <div className="container mx-auto px-4">
        <div className="flex justify-between h-16">
          <div className="flex">
            <div className="flex-shrink-0 flex items-center">
              <Link to="/" className="text-brand-600 text-xl font-bold">
                reLeaf
              </Link>
            </div>
            <div className="hidden sm:ml-6 sm:flex sm:items-center">
              <div className="space-x-4">
                <Link 
                  to="/" 
                  className={`px-3 py-2 rounded-md text-sm font-medium ${
                    location.pathname === '/' 
                      ? 'text-brand-600 bg-brand-50' 
                      : 'text-gray-700 hover:text-brand-600 hover:bg-brand-50'
                  }`}
                >
                  Ana Sayfa
                </Link>
                {isAuthenticated && (
                  <Link
                    to="/dashboard"
                    className={`px-3 py-2 rounded-md text-sm font-medium ${
                      location.pathname === '/dashboard'
                        ? 'text-brand-600 bg-brand-50'
                        : 'text-gray-700 hover:text-brand-600 hover:bg-brand-50'
                    }`}
                  >
                    Etkinliklerim
                  </Link>
                )}
              </div>
            </div>
          </div>

          <div className="hidden sm:flex sm:items-center">
            {isAuthenticated ? (
              <div className="ml-3 relative flex items-center space-x-4">
                <Link 
                  to={`/profile/${user?.userId}`} 
                  className="flex items-center text-sm font-medium text-gray-700 hover:text-brand-600"
                >
                  <div className="flex items-center">
                    <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center text-brand-500 mr-2">
                      {user?.profilePicture ? (
                        <img 
                          src={user.profilePicture} 
                          alt={user.name} 
                          className="w-8 h-8 rounded-full object-cover" 
                        />
                      ) : (
                        <span className="text-sm font-medium">
                          {user?.name?.charAt(0)}{user?.surname?.charAt(0)}
                        </span>
                      )}
                    </div>
                    <span>{user?.name || 'Kullanıcı'}</span>
                  </div>
                </Link>
                <button 
                  onClick={handleLogout}
                  className="text-sm text-red-600 hover:text-red-700"
                >
                  Çıkış
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-4">
                <Link 
                  to="/login" 
                  className="text-gray-700 hover:text-brand-600 px-3 py-2 text-sm font-medium"
                >
                  Giriş Yap
                </Link>
                <Link 
                  to="/register" 
                  className="bg-brand-600 text-white hover:bg-brand-700 px-4 py-2 rounded-md text-sm font-medium"
                >
                  Kayıt Ol
                </Link>
              </div>
            )}
          </div>

          <div className="flex items-center sm:hidden">
            <button 
              onClick={toggleMobileMenu}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-700 hover:text-brand-600 hover:bg-brand-50 focus:outline-none"
              aria-expanded="false"
            >
              <span className="sr-only">Ana menüyü aç</span>
              <svg 
                className={`${mobileMenuOpen ? 'hidden' : 'block'} h-6 w-6`} 
                xmlns="http://www.w3.org/2000/svg" 
                fill="none" 
                viewBox="0 0 24 24" 
                stroke="currentColor" 
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
              <svg 
                className={`${mobileMenuOpen ? 'block' : 'hidden'} h-6 w-6`} 
                xmlns="http://www.w3.org/2000/svg" 
                fill="none" 
                viewBox="0 0 24 24" 
                stroke="currentColor" 
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div className={`${mobileMenuOpen ? 'block' : 'hidden'} sm:hidden`}>
        <div className="px-2 pt-2 pb-3 space-y-1">
          <Link 
            to="/" 
            onClick={closeMobileMenu}
            className={`block px-3 py-2 rounded-md text-base font-medium ${
              location.pathname === '/' 
                ? 'text-brand-600 bg-brand-50' 
                : 'text-gray-700 hover:text-brand-600 hover:bg-brand-50'
            }`}
          >
            Ana Sayfa
          </Link>
          {isAuthenticated && (
            <Link
              to="/dashboard"
              onClick={closeMobileMenu}
              className={`block px-3 py-2 rounded-md text-base font-medium ${
                location.pathname === '/dashboard'
                  ? 'text-brand-600 bg-brand-50'
                  : 'text-gray-700 hover:text-brand-600 hover:bg-brand-50'
              }`}
            >
              Etkinliklerim
            </Link>
          )}
        </div>
        
        <div className="pt-4 pb-3 border-t border-gray-200">
          {isAuthenticated ? (
            <div className="px-4 space-y-3">
              <div className="flex items-center">
                <div className="w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center text-brand-500">
                  {user?.profilePicture ? (
                    <img 
                      src={user.profilePicture} 
                      alt={user.name} 
                      className="w-10 h-10 rounded-full object-cover" 
                    />
                  ) : (
                    <span className="text-lg font-medium">
                      {user?.name?.charAt(0)}{user?.surname?.charAt(0)}
                    </span>
                  )}
                </div>
                <div className="ml-3">
                  <div className="text-base font-medium text-gray-800">{user?.name} {user?.surname}</div>
                  <div className="text-sm font-medium text-gray-500">{user?.email}</div>
                </div>
              </div>
              <div className="space-y-1">
                <Link 
                  to={`/profile/${user?.userId}`} 
                  onClick={closeMobileMenu}
                  className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:text-brand-600 hover:bg-brand-50"
                >
                  Profilim
                </Link>
                <button 
                  onClick={handleLogout}
                  className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  Çıkış Yap
                </button>
              </div>
            </div>
          ) : (
            <div className="px-4 space-y-2">
              <Link 
                to="/login" 
                onClick={closeMobileMenu}
                className="block text-gray-700 hover:text-brand-600 px-3 py-2 rounded-md text-base font-medium"
              >
                Giriş Yap
              </Link>
              <Link 
                to="/register" 
                onClick={closeMobileMenu}
                className="block bg-brand-600 text-white hover:bg-brand-700 px-3 py-2 rounded-md text-base font-medium"
              >
                Kayıt Ol
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar; 