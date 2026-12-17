// Kullanıcıya gösterilen durum etiketleri (DESIGN.md > Durum rozetleri).
// Ham backend değerleri (Pending, Completed...) hiçbir zaman ekrana yazılmaz;
// her zaman buradaki Türkçe etiket ve durum rengiyle gösterilir.

export const STATUS_TONES = {
  success: 'bg-success-bg text-success',
  warning: 'bg-warning-bg text-warning',
  danger: 'bg-danger-bg text-danger',
  info: 'bg-info-bg text-info',
  neutral: 'bg-surface-muted text-ink-muted',
};

const UNKNOWN = { label: 'Bilinmiyor', tone: 'neutral' };

// Gözlem / fotoğraf analizi durumu
const ANALYSIS_STATUS = {
  pending: { label: 'Analiz bekliyor', tone: 'warning' },
  processing: { label: 'Analiz bekliyor', tone: 'warning' },
  completed: { label: 'Analiz edildi', tone: 'success' },
  failed: { label: 'Analiz edilemedi', tone: 'danger' },
};

export const getAnalysisStatus = (value) =>
  ANALYSIS_STATUS[String(value ?? '').toLowerCase()] || UNKNOWN;

// Etkinlik durumu: tamamlandı mı, yaklaşıyor mu, tarihi geçti mi
export const getEventStatus = (event) => {
  if (!event) return UNKNOWN;
  if (event.isCompleted) return { label: 'Tamamlandı', tone: 'neutral' };
  const date = event.eventDate ? new Date(event.eventDate) : null;
  if (date && !Number.isNaN(date.getTime()) && date < new Date()) {
    return { label: 'Tamamlanmayı bekliyor', tone: 'warning' };
  }
  return { label: 'Yaklaşıyor', tone: 'info' };
};

export const PARTICIPATING_STATUS = { label: 'Katılıyorsun', tone: 'success' };
export const ORGANIZER_STATUS = { label: 'Organizatör', tone: 'warning' };

// Tarih biçimleri: "12 Aralık 2026, 10:00"
export const formatEventDate = (value, { withTime = true } = {}) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Tarih belirtilmemiş';
  const day = date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  if (!withTime) return day;
  const time = date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  return `${day}, ${time}`;
};
