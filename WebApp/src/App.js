import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import api from './services/api';

// Sayfalar
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import VerifyEmail from './pages/VerifyEmail';
import Dashboard from './pages/Dashboard';
import EventDetails from './pages/EventDetails';
import UserProfile from './pages/UserProfile';
import CreateEvent from './pages/CreateEvent';
import EditEvent from './pages/EditEvent';
import Blog from './pages/Blog';
import BlogPost from './pages/BlogPost';
import About from './pages/About';
import Events from './pages/Events';
import Organizations from './pages/Organizations';
import OrganizationProfile from './pages/OrganizationProfile';
import CreateOrganization from './pages/CreateOrganization';
import EditOrganization from './pages/EditOrganization';

// Bileşenler
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import EmailVerificationBanner from './components/EmailVerificationBanner';

// Giriş gerektiren sayfalar. Kullanıcı giriş yaptıktan sonra
// gitmek istediği sayfaya (ve taşıdığı verilere) geri döner.
const ProtectedRoute = ({ children }) => {
  const location = useLocation();

  if (!api.auth.isAuthenticated()) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
};

// Rota değişince yeni sayfa hafifçe aşağıdan kayarak ve belirerek gelir.
// Aynı sayfadaki #bağlantılar (ör. haritaya kaydırma) animasyonu tetiklemez.
const PageTransition = ({ children }) => {
  const location = useLocation();
  return (
    <div key={location.pathname} className="page-enter">
      {children}
    </div>
  );
};

function App() {
  // Dil değişince tüm uygulama yeniden çizilir; böylece yardımcı fonksiyonlardan
  // gelen etiketler (etkinlik türü, durum rozeti...) da seçili dile geçer.
  const { t, i18n } = useTranslation();

  React.useEffect(() => {
    document.title = 'reLeaf';
    document.querySelector('meta[name="description"]')?.setAttribute('content', t('meta.description'));
  }, [t, i18n.resolvedLanguage]);

  return (
    <Router>
      <div className="flex flex-col min-h-screen">
        <Navbar />
        <EmailVerificationBanner />

        <main className="flex-grow">
          <PageTransition>
          <Routes>
            {/* Herkese açık rotalar */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            {/* E-postadaki bağlantılar bu sayfalara çıkar (?token=...) */}
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/verify-organization" element={<VerifyEmail forOrganization />} />
            {/* Etkinlik detayı paylaşılabilir olsun diye girişsiz açılır;
                katılma gibi eylemler sayfanın içinde giriş ister. */}
            <Route path="/events/:id" element={<EventDetails />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:slug" element={<BlogPost />} />
            <Route path="/hakkimizda" element={<About />} />
            <Route path="/etkinlikler" element={<Events />} />
            {/* İngilizce adresler: uluslararası paylaşım için aynı sayfalara çıkar */}
            <Route path="/events" element={<Events />} />
            <Route path="/about" element={<About />} />
            {/* Kuruluşlar: belediye, STK, şirket sayfaları herkese açık */}
            <Route path="/organizations" element={<Organizations />} />
            <Route path="/org/:slug" element={<OrganizationProfile />} />
            <Route
              path="/organizations/new"
              element={
                <ProtectedRoute>
                  <CreateOrganization />
                </ProtectedRoute>
              }
            />
            <Route
              path="/org/:slug/edit"
              element={
                <ProtectedRoute>
                  <EditOrganization />
                </ProtectedRoute>
              }
            />

            {/* Korumalı rotalar */}
            <Route
              path="/create-event"
              element={
                <ProtectedRoute>
                  <CreateEvent />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/events/:id/edit"
              element={
                <ProtectedRoute>
                  <EditEvent />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <UserProfile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile/:userId"
              element={
                <ProtectedRoute>
                  <UserProfile />
                </ProtectedRoute>
              }
            />

            {/* Eşleşmeyen rotaları ana sayfaya yönlendir */}
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
          </PageTransition>
        </main>

        <Footer />
      </div>

      <Toaster
        position="top-center"
        toastOptions={{
          duration: 4000,
          style: {
            fontFamily: 'inherit',
            fontSize: '15px',
            color: '#1C2822',
            borderRadius: '12px',
            boxShadow: '0 12px 32px rgba(16, 41, 30, 0.18)',
          },
          // DESIGN.md: success #2D6A4F, danger #A63D3D
          success: { iconTheme: { primary: '#2D6A4F', secondary: '#fff' } },
          error: { iconTheme: { primary: '#A63D3D', secondary: '#fff' } },
        }}
      />
    </Router>
  );
}

export default App;
