// Etkinlik listeleri için ortak yardımcılar (ana sayfa ve Etkinlikler sayfası)

export const getParticipantCount = (event) => event.participantCount || event.participants?.length || 0;

const time = (event) => {
  const t = new Date(event.eventDate).getTime();
  return Number.isNaN(t) ? null : t;
};

// Tamamlanmamış ve tarihi henüz gelmemiş etkinlik
export const isUpcoming = (event, now = Date.now()) => {
  if (event.isCompleted) return false;
  const t = time(event);
  return t !== null && t >= now;
};

// Başlama saati geçti ama düzenleyen henüz tamamlamadı
export const isAwaitingCompletion = (event, now = Date.now()) => {
  const t = time(event);
  return !event.isCompleted && t !== null && t < now;
};

// Puan dağıtılması için gereken en az katılımcı (backend ile aynı: MinParticipantsForPoints)
export const MIN_PARTICIPANTS_FOR_POINTS = 2;

// En yakın tarihten başlayarak yaklaşan etkinlikler
export const getUpcomingEvents = (events = []) => {
  const now = Date.now();
  return events.filter((e) => isUpcoming(e, now)).sort((a, b) => time(a) - time(b));
};

// Tamamlanmış ya da tarihi geçmiş etkinlikler, en yeniden eskiye
export const getPastEvents = (events = []) => {
  const now = Date.now();
  return events.filter((e) => !isUpcoming(e, now)).sort((a, b) => (time(b) ?? 0) - (time(a) ?? 0));
};
