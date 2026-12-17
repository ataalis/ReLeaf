import { resolveMediaUrl } from './media';

// Etkinlik fotoğraflarının önce/sonra etiketleri (backend'deki media_type değerleri)
export const PHASES = ['before', 'after', 'general'];

export const getPhase = (media) =>
  media?.mediaType === 'before' || media?.mediaType === 'after' ? media.mediaType : 'general';

// Backend tarihleri UTC olarak saklar ama saat dilimi eki olmadan döndürebilir
const parseUtc = (value) => {
  if (!value) return null;
  const text = String(value);
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(text) ? text : `${text}Z`);
};

// "Sonra" fotoğrafı etkinlik başladıktan ya da tamamlandıktan sonra eklenebilir (backend aynı kuralı uygular)
export const afterPhotosAllowed = (event) => {
  if (!event) return false;
  if (event.isCompleted) return true;
  const date = parseUtc(event.eventDate);
  return !!date && date <= new Date();
};

const byUploadOrder = (a, b) => (a.mediaId || 0) - (b.mediaId || 0);

// Ham medya listesini galeride kullanılacak biçime çevirir: { mediaId, url, phase, userId }
export const toEventPhotos = (mediaList) =>
  (mediaList || [])
    .filter((m) => m && m.filePath)
    .slice()
    .sort(byUploadOrder)
    .map((m) => ({ mediaId: m.mediaId, url: resolveMediaUrl(m.filePath), phase: getPhase(m), userId: m.userId }));

// Karşılaştırmada gösterilecek çift: organizatörün seçtiği vitrin, yoksa ilk "önce" ve son "sonra" fotoğrafı
export const getShowcasePair = (event, photos) => {
  const befores = photos.filter((p) => p.phase === 'before');
  const afters = photos.filter((p) => p.phase === 'after');
  const before = befores.find((p) => p.mediaId === event?.showcaseBeforeMediaId) || befores[0] || null;
  const after = afters.find((p) => p.mediaId === event?.showcaseAfterMediaId) || afters[afters.length - 1] || null;
  return { before, after };
};
