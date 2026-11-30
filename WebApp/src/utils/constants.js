// Uygulama genelinde kullanılan sabitler.

// Backend adresi. Yayın ortamında WebApp/.env içindeki REACT_APP_API_URL ile değiştirilir.
export const API_BASE_URL = (process.env.REACT_APP_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
export const API_URL = `${API_BASE_URL}/api`;

export const DEFAULT_EVENT_IMAGE = '/assets/images/default-event.jpg';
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

// Etkinlik türleri: etiket ve rozet renkleri
export const EVENT_TYPES = [
  { value: 'temizlik', label: 'Çevre Temizliği', tagClass: 'bg-blue-100 text-blue-800' },
  { value: 'agaclandirma', label: 'Ağaçlandırma', tagClass: 'bg-brand-100 text-brand-800' },
  { value: 'egitim', label: 'Çevre Eğitimi', tagClass: 'bg-purple-100 text-purple-800' },
  { value: 'geridonusum', label: 'Geri Dönüşüm', tagClass: 'bg-yellow-100 text-yellow-800' },
  { value: 'diger', label: 'Diğer', tagClass: 'bg-gray-100 text-gray-800' },
];

export const getEventType = (value) =>
  EVENT_TYPES.find((type) => type.value === value) || EVENT_TYPES[EVENT_TYPES.length - 1];

// Footer'daki sosyal medya bağlantıları. Adres girilmeyenler gösterilmez.
export const SOCIAL_LINKS = {
  instagram: '',
  x: '',
  github: '',
};
