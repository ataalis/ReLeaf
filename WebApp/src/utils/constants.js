// Uygulama genelinde kullanılan sabitler.

// Backend adresi. Yayın ortamında WebApp/.env içindeki REACT_APP_API_URL ile değiştirilir.
export const API_BASE_URL = (process.env.REACT_APP_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
export const API_URL = `${API_BASE_URL}/api`;

export const DEFAULT_EVENT_IMAGE = '/assets/images/default-event.svg';
export const DEFAULT_USER_IMAGE = '/assets/images/default-user.png';

// Haritanın varsayılan görünümü (Türkiye)
export const MAP_DEFAULT_CENTER = [39.1667, 35.6667];

// Harita altlıkları
export const MAP_TILES = {
  street: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; <a href="https://www.esri.com/">Esri</a>, HERE, Garmin, &copy; OpenStreetMap katkıcıları',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; <a href="https://www.esri.com/">Esri</a>',
  },
};

// Etkinlik türleri: etiket ve rozet renkleri (DESIGN.md > Etkinlik türleri)
export const EVENT_TYPES = [
  { value: 'temizlik', label: 'Çevre Temizliği ve Atık Toplama', tagClass: 'bg-event-cleanup-bg text-event-cleanup' },
  { value: 'kiyi', label: 'Kıyı ve Su Temizliği', tagClass: 'bg-event-coast-bg text-event-coast' },
  { value: 'agaclandirma', label: 'Ağaçlandırma', tagClass: 'bg-event-planting-bg text-event-planting' },
  { value: 'egitim', label: 'Çevre Eğitimi', tagClass: 'bg-event-education-bg text-event-education' },
  { value: 'diger', label: 'Diğer', tagClass: 'bg-event-other-bg text-event-other' },
];

export const getEventType = (value) =>
  EVENT_TYPES.find((type) => type.value === value) || EVENT_TYPES[EVENT_TYPES.length - 1];

// Footer'daki sosyal medya bağlantıları. Adres girilmeyenler gösterilmez.
export const SOCIAL_LINKS = {
  instagram: '',
  x: '',
  github: '',
};
