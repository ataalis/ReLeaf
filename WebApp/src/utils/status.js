// Kullanıcıya gösterilen durum etiketleri (DESIGN.md > Durum rozetleri).
// Ham backend değerleri (Pending, Completed...) hiçbir zaman ekrana yazılmaz;
// her zaman seçili dildeki etiket ve durum rengiyle gösterilir.
import i18n, { currentLocale } from '../i18n';

export const STATUS_TONES = {
  success: 'bg-success-bg text-success',
  warning: 'bg-warning-bg text-warning',
  danger: 'bg-danger-bg text-danger',
  info: 'bg-info-bg text-info',
  neutral: 'bg-surface-muted text-ink-muted',
};

// Etiket her okunduğunda seçili dilde çevrilir
const status = (key, tone) => ({
  tone,
  get label() {
    return i18n.t(`status.${key}`);
  },
});

const UNKNOWN = status('unknown', 'neutral');

// Gözlem / fotoğraf analizi durumu
const ANALYSIS_STATUS = {
  pending: status('analysisPending', 'warning'),
  processing: status('analysisPending', 'warning'),
  completed: status('analysisCompleted', 'success'),
  failed: status('analysisFailed', 'danger'),
};

export const getAnalysisStatus = (value) =>
  ANALYSIS_STATUS[String(value ?? '').toLowerCase()] || UNKNOWN;

// Etkinlik durumu: tamamlandı mı, yaklaşıyor mu, tarihi geçti mi
export const getEventStatus = (event) => {
  if (!event) return UNKNOWN;
  if (event.isCompleted) return status('completed', 'neutral');
  const date = event.eventDate ? new Date(event.eventDate) : null;
  if (date && !Number.isNaN(date.getTime()) && date < new Date()) {
    return status('awaitingCompletion', 'warning');
  }
  return status('upcoming', 'info');
};

export const PARTICIPATING_STATUS = status('participating', 'success');
export const ORGANIZER_STATUS = status('organizer', 'warning');

// Tarih biçimleri, seçili dile göre: "12 Aralık 2026, 10:00" / "December 12, 2026, 10:00 AM"
export const formatEventDate = (value, { withTime = true } = {}) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return i18n.t('status.noDate');
  const locale = currentLocale();
  const day = date.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
  if (!withTime) return day;
  const time = date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  return `${day}, ${time}`;
};

// Kısa tarih, seçili dile göre: "12.12.2026" / "12/12/2026"
export const formatShortDate = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(currentLocale());
};

// Uzun tarih (saatsiz): "12 Aralık 2026" / "December 12, 2026"
export const formatLongDate = (value) => formatEventDate(value, { withTime: false });
