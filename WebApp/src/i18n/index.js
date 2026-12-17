// Çok dil desteği (i18next). Metinler locales/<dil>/<bölüm>.json dosyalarındadır;
// her bölüm çeviri anahtarlarının ilk parçasıdır: t('nav.home'), t('events.title')...
// Yeni dil eklemek için: locales altına aynı dosyalarla yeni klasör açıp
// SUPPORTED_LANGUAGES listesine eklemek yeterli.
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

export const SUPPORTED_LANGUAGES = [
  { code: 'tr', label: 'Türkçe', short: 'TR', locale: 'tr-TR' },
  { code: 'en', label: 'English', short: 'EN', locale: 'en-US' },
];

export const LANGUAGE_STORAGE_KEY = 'releaf_lang';

// locales/<dil>/*.json dosyalarını otomatik toplar
const loadLocale = (context) =>
  context.keys().reduce((acc, key) => {
    const section = key.replace(/^\.\//, '').replace(/\.json$/, '');
    acc[section] = context(key);
    return acc;
  }, {});

const resources = {
  tr: { translation: loadLocale(require.context('./locales/tr', false, /\.json$/)) },
  en: { translation: loadLocale(require.context('./locales/en', false, /\.json$/)) },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    supportedLngs: SUPPORTED_LANGUAGES.map((l) => l.code),
    nonExplicitSupportedLngs: true, // en-GB -> en, tr-TR -> tr
    // Desteklenmeyen tarayıcı dillerinde İngilizce açılır
    fallbackLng: { tr: ['en'], default: ['en', 'tr'] },
    detection: {
      order: ['querystring', 'localStorage', 'navigator', 'htmlTag'],
      lookupQuerystring: 'lang',
      lookupLocalStorage: LANGUAGE_STORAGE_KEY,
      caches: ['localStorage'],
    },
    interpolation: { escapeValue: false }, // React zaten kaçışlıyor
    returnNull: false,
  });

const syncDocument = (lng) => {
  const code = (lng || 'tr').split('-')[0];
  document.documentElement.lang = code;
  document.documentElement.dir = i18n.dir(code);
};
syncDocument(i18n.resolvedLanguage);
i18n.on('languageChanged', syncDocument);

// Seçili dilin tarih/sayı biçimi için BCP 47 kodu (ör. tr-TR, en-US)
export const currentLocale = () => {
  const code = i18n.resolvedLanguage || 'tr';
  return SUPPORTED_LANGUAGES.find((l) => l.code === code)?.locale || code;
};

export const formatNumber = (value, options) =>
  new Intl.NumberFormat(currentLocale(), options).format(value ?? 0);

export default i18n;
