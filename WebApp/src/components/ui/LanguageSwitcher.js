import React from 'react';
import { useTranslation } from 'react-i18next';
import { FiGlobe } from 'react-icons/fi';
import { SUPPORTED_LANGUAGES } from '../../i18n';

// Dil seçici. Seçim localStorage'da saklanır; sayfa yenilenmeden tüm metinler değişir.
const LanguageSwitcher = ({ className = '', full = false }) => {
  const { t, i18n } = useTranslation();
  const current = i18n.resolvedLanguage;

  return (
    <label className={`relative inline-flex items-center gap-1.5 text-label text-ink-muted ${className}`}>
      <FiGlobe size={16} aria-hidden="true" />
      <span className="sr-only">{t('common.language')}</span>
      <select
        value={current}
        onChange={(e) => i18n.changeLanguage(e.target.value)}
        className="appearance-none bg-transparent pr-1 py-1.5 cursor-pointer rounded-md hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code} lang={lang.code}>
            {full ? lang.label : lang.short}
          </option>
        ))}
      </select>
    </label>
  );
};

export default LanguageSwitcher;
