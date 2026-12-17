import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiInstagram, FiGithub } from 'react-icons/fi';
import { FaXTwitter } from 'react-icons/fa6';
import api from '../services/api';
import { SOCIAL_LINKS } from '../utils/constants';
import Logo from './ui/Logo';
import { FooterLandscape } from './illustrations/Scenery';

const socialItems = [
  { key: 'instagram', label: 'Instagram', Icon: FiInstagram },
  { key: 'x', label: 'X', Icon: FaXTwitter },
  { key: 'github', label: 'GitHub', Icon: FiGithub },
].filter(({ key }) => SOCIAL_LINKS[key]);

// Yenilenebilir enerji kaynakları için ince çizgili, dekoratif simgeler
const EnergyIcon = ({ children }) => (
  <svg
    viewBox="0 0 48 48"
    className="w-9 h-9 sm:w-11 sm:h-11"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const blade = 'M24 16.2 L23 4 Q24 2.5 25 4 Z';

const energyIcons = [
  // Güneş
  <>
    <circle cx="24" cy="24" r="7" />
    <path d="M24 9v4M24 35v4M9 24h4M35 24h4M13.4 13.4l2.8 2.8M31.8 31.8l2.8 2.8M13.4 34.6l2.8-2.8M31.8 16.2l2.8-2.8" />
  </>,
  // Rüzgar gülü
  <>
    <path d="M22.5 46 L23.4 20 M25.5 46 L24.6 20" />
    <circle cx="24" cy="18" r="1.8" />
    <path d={blade} />
    <path d={blade} transform="rotate(120 24 18)" />
    <path d={blade} transform="rotate(240 24 18)" />
  </>,
  // Güneş paneli
  <>
    <path d="M8 30 L14 16 H40 L34 30 Z" />
    <path d="M16.7 30 L22.7 16 M25.3 30 L31.3 16 M11 23 H37" />
    <path d="M24 30 V44 M18 44 H30" />
  </>,
  // Jeotermal enerji
  <>
    <path d="M4 30 H44" />
    <path d="M10 30 V21 H24 V30 M28 30 L29.5 18 H36.5 L38 30" />
    <path d="M33 15 q-2 -3 0 -6 q2 -3 0 -6" />
    <path d="M8 37 q3 -2 6 0 t6 0 t6 0 t6 0 t6 0 M14 43 q3 -2 6 0 t6 0 t6 0" />
  </>,
  // Hidroelektrik (baraj)
  <>
    <path d="M20 10 H26 L30 42 H20 Z" />
    <path d="M4 16 q2.5 -2 5 0 t5 0 t5 0 M4 23 q2.5 -2 5 0 t5 0 t5 0" />
    <path d="M30 38 q2.5 -2 5 0 t5 0 t4 0" />
  </>,
  // Rüzgar gülü (ritim için ikinci, daha küçük)
  <g transform="translate(6 10) scale(0.75)">
    <path d="M22.5 46 L23.4 20 M25.5 46 L24.6 20" />
    <circle cx="24" cy="18" r="1.8" />
    <path d={blade} />
    <path d={blade} transform="rotate(120 24 18)" />
    <path d={blade} transform="rotate(240 24 18)" />
  </g>,
];

const Footer = () => {
  useLocation(); // sayfa değişince giriş durumunu yeniden oku
  const isAuthenticated = api.auth.isAuthenticated();
  const user = api.auth.getCurrentUser();

  return (
    <footer className="relative bg-surface mt-16">
      {/* Sayfa ile footer arasında sert çizgi yerine manzara şeridi */}
      <FooterLandscape className="absolute bottom-full left-0 w-full h-[72px] md:h-[110px] pointer-events-none" />
      <div className="max-w-content mx-auto px-4 lg:px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <Link to="/" className="inline-flex items-center gap-2 text-primary text-title-md font-bold">
              <Logo className="w-7 h-7" />
              reLeaf
            </Link>
            <p className="mt-3 text-body-sm text-ink-muted max-w-xs">
              Çevre gönüllülerini bir araya getiren platform. Etkinlik düzenle, katıl, doğaya katkını
              puan ve rozetlerle görünür kıl.
            </p>
          </div>

          <div>
            <h3 className="text-label text-ink">Keşfet</h3>
            <ul className="mt-3 space-y-2 text-body-sm">
              <li>
                <Link to="/" className="text-ink-muted hover:text-primary hover:underline underline-offset-2">Ana Sayfa</Link>
              </li>
              <li>
                <Link to="/#etkinlik-haritasi" className="text-ink-muted hover:text-primary hover:underline underline-offset-2">Etkinlik Haritası</Link>
              </li>
              <li>
                <Link to="/etkinlikler" className="text-ink-muted hover:text-primary hover:underline underline-offset-2">Etkinlikler</Link>
              </li>
              <li>
                <Link to="/blog" className="text-ink-muted hover:text-primary hover:underline underline-offset-2">Haberler ve Yazılar</Link>
              </li>
              {isAuthenticated ? (
                <li>
                  <Link to={`/profile/${user?.userId}`} className="text-ink-muted hover:text-primary hover:underline underline-offset-2">Profilim</Link>
                </li>
              ) : (
                <>
                  <li>
                    <Link to="/register" className="text-ink-muted hover:text-primary hover:underline underline-offset-2">Kayıt Ol</Link>
                  </li>
                  <li>
                    <Link to="/login" className="text-ink-muted hover:text-primary hover:underline underline-offset-2">Giriş Yap</Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-label text-ink">Hakkında</h3>
            <p className="mt-3 text-body-sm text-ink-muted">
              reLeaf; ağaç dikme, kıyı ve park temizliği gibi çevre etkinliklerini haritada buluşturan
              gönüllü bir topluluk projesidir.
            </p>
            <Link to="/hakkimizda" className="mt-2 inline-block text-body-sm text-link hover:underline underline-offset-2">
              Hakkımızda daha fazlası
            </Link>
            {socialItems.length > 0 && (
              <div className="mt-4 flex gap-3">
                {socialItems.map(({ key, label, Icon }) => (
                  <a
                    key={key}
                    href={SOCIAL_LINKS[key]}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="w-11 h-11 flex items-center justify-center rounded-full bg-forest-50 text-primary hover:bg-primary-soft"
                  >
                    <Icon size={18} />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-10 flex items-end justify-center gap-6 sm:gap-12 border-b border-line text-forest-700 opacity-25">
          {energyIcons.map((icon, i) => (
            <EnergyIcon key={i}>{icon}</EnergyIcon>
          ))}
        </div>

        <div className="pt-6 text-caption text-ink-muted text-center">
          © {new Date().getFullYear()} reLeaf. Doğa için, birlikte.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
