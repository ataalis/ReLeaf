import { API_BASE_URL } from './constants';

// Backend'in döndürdüğü göreli dosya yolunu (/uploads/...) tam adrese çevirir.
export const resolveMediaUrl = (path) => {
  if (!path) return null;
  return path.startsWith('http') ? path : `${API_BASE_URL}${path}`;
};

// Görsel yüklenemezse yedek görsele geçer (sonsuz döngüye girmeden).
export const fallbackImage = (fallbackSrc) => (e) => {
  if (e.target.dataset.fallback) return;
  e.target.dataset.fallback = 'true';
  e.target.src = fallbackSrc;
};
