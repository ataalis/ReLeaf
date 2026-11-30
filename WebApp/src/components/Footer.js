import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiInstagram, FiGithub } from 'react-icons/fi';
import { FaXTwitter } from 'react-icons/fa6';
import api from '../services/api';
import { SOCIAL_LINKS } from '../utils/constants';
import Logo from './ui/Logo';

const socialItems = [
  { key: 'instagram', label: 'Instagram', Icon: FiInstagram },
  { key: 'x', label: 'X', Icon: FaXTwitter },
  { key: 'github', label: 'GitHub', Icon: FiGithub },
].filter(({ key }) => SOCIAL_LINKS[key]);

const Footer = () => {
  useLocation(); // sayfa değişince giriş durumunu yeniden oku
  const isAuthenticated = api.auth.isAuthenticated();
  const user = api.auth.getCurrentUser();

  return (
    <footer className="bg-white border-t border-gray-200 mt-12">
      <div className="container mx-auto px-4 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <Link to="/" className="inline-flex items-center gap-2 text-brand-600 text-xl font-bold">
              <Logo className="w-7 h-7" />
              reLeaf
            </Link>
            <p className="mt-3 text-sm text-gray-600 max-w-xs">
              Çevre gönüllülerini bir araya getiren platform. Etkinlik düzenle, katıl, doğaya katkını
              puan ve rozetlerle görünür kıl.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Keşfet</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/" className="text-gray-600 hover:text-brand-600">Ana Sayfa</Link>
              </li>
              <li>
                <Link to="/#etkinlik-haritasi" className="text-gray-600 hover:text-brand-600">Etkinlik Haritası</Link>
              </li>
              {isAuthenticated ? (
                <li>
                  <Link to={`/profile/${user?.userId}`} className="text-gray-600 hover:text-brand-600">Profilim</Link>
                </li>
              ) : (
                <>
                  <li>
                    <Link to="/register" className="text-gray-600 hover:text-brand-600">Kayıt Ol</Link>
                  </li>
                  <li>
                    <Link to="/login" className="text-gray-600 hover:text-brand-600">Giriş Yap</Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Hakkında</h3>
            <p className="mt-3 text-sm text-gray-600">
              reLeaf; ağaç dikme, kıyı ve park temizliği gibi çevre etkinliklerini haritada buluşturan
              gönüllü bir topluluk projesidir.
            </p>
            {socialItems.length > 0 && (
              <div className="mt-4 flex gap-3">
                {socialItems.map(({ key, label, Icon }) => (
                  <a
                    key={key}
                    href={SOCIAL_LINKS[key]}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="w-9 h-9 flex items-center justify-center rounded-full bg-brand-50 text-brand-700 hover:bg-brand-100"
                  >
                    <Icon size={18} />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-gray-100 text-sm text-gray-500 text-center">
          © {new Date().getFullYear()} reLeaf. Doğa için, birlikte.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
