// Kuruluş türleri ve ülke yardımcıları
import i18n, { currentLocale } from '../i18n';
import { organizationService } from '../services/api';

// value backend'de saklanan sabit anahtardır; label seçili dilde okunur (locales/*/orgTypes.json)
const orgType = (value, tagClass) => ({
  value,
  tagClass,
  get label() {
    return i18n.t(`orgTypes.${value}`);
  },
  get plural() {
    return i18n.t(`orgTypes.plural.${value}`);
  },
});

export const ORG_TYPES = [
  orgType('municipality', 'bg-info-bg text-info'),
  orgType('ngo', 'bg-success-bg text-success'),
  orgType('company', 'bg-event-coast-bg text-event-coast'),
  orgType('other', 'bg-surface-muted text-ink-muted'),
];

export const getOrgType = (value) => ORG_TYPES.find((t) => t.value === value) || ORG_TYPES[ORG_TYPES.length - 1];

// ISO 3166-1 alfa-2 kodları; ad seçili dilde Intl.DisplayNames ile yazılır
export const COUNTRY_CODES = (
  'AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR ' +
  'CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HK HN HR HT HU ID IE ' +
  'IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM ' +
  'MN MO MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PS PT PW PY QA RO RS RU RW SA SB SC SD ' +
  'SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS XK ' +
  'YE ZA ZM ZW'
).split(' ');

export const countryName = (code) => {
  if (!code) return '';
  try {
    return new Intl.DisplayNames([currentLocale()], { type: 'region' }).of(code) || code;
  } catch {
    return code;
  }
};

// Ülkeler seçili dildeki adlarına göre sıralı
export const getCountryOptions = () =>
  COUNTRY_CODES.map((code) => ({ code, name: countryName(code) })).sort((a, b) =>
    a.name.localeCompare(b.name, currentLocale())
  );

export const formatOrgLocation = (org) => [org?.city, countryName(org?.countryCode)].filter(Boolean).join(', ');

// Kişinin yöneticisi olduğu kuruluşlar. Aynı sayfada birkaç bileşen istese de tek istek gider.
let mineCache = null;
export const getMyOrganizations = ({ refresh = false } = {}) => {
  if (!mineCache || refresh) {
    mineCache = organizationService
      .mine()
      .then((res) => (Array.isArray(res.data) ? res.data : []))
      .catch(() => {
        mineCache = null;
        return [];
      });
  }
  return mineCache;
};

export const clearMyOrganizationsCache = () => {
  mineCache = null;
};
