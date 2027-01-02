import axios from 'axios';
import { API_URL } from '../utils/constants';
import { resolveMediaUrl } from '../utils/media';
import i18n from '../i18n';

const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  withCredentials: false,
});

// Oturum bilgisi: "Beni hatırla" seçildiyse localStorage'da (tarayıcı kapansa da kalır),
// seçilmediyse sessionStorage'da (sekme kapanınca silinir) tutulur.
const TOKEN_KEY = 'auth_token';
const USER_KEY = 'user';
const readSession = (key) => localStorage.getItem(key) ?? sessionStorage.getItem(key);

// Her isteğe oturum token'ını ekle
apiClient.interceptors.request.use((config) => {
  // Backend ileride hata mesajlarını bu dile göre döndürebilsin
  config.headers['Accept-Language'] = i18n.resolvedLanguage || 'tr';
  const token = readSession(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Token geçersiz veya süresi dolmuşsa oturumu kapat. Girişteki 401 hatalı şifredir, sayfa onu gösterir.
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401 && error.config?.url !== '/auth/login') {
      authService.logout();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Kullanıcı kimlik doğrulama servisi
export const authService = {
  register: (userData) => apiClient.post('/auth/register', userData),

  login: async (email, password, remember = true) => {
    const response = await apiClient.post('/auth/login', { email, password });
    if (response.data && response.data.token) {
      authService.logout();
      const storage = remember ? localStorage : sessionStorage;
      storage.setItem(TOKEN_KEY, response.data.token);
      storage.setItem(USER_KEY, JSON.stringify(response.data.user));
    }
    return response;
  },

  logout: () => {
    [localStorage, sessionStorage].forEach((storage) => {
      storage.removeItem(TOKEN_KEY);
      storage.removeItem(USER_KEY);
    });
  },

  getCurrentUser: () => {
    const userStr = readSession(USER_KEY);
    return userStr ? JSON.parse(userStr) : null;
  },

  // Profil güncellenince oturumdaki kullanıcı bilgisini de güncelle (navbar'da görünen ad vb.)
  updateCurrentUser: (changes) => {
    const storage = localStorage.getItem(USER_KEY) ? localStorage : sessionStorage;
    const current = authService.getCurrentUser();
    if (current) {
      storage.setItem(USER_KEY, JSON.stringify({ ...current, ...changes }));
      // Aynı sekmedeki navbar'ın da güncellenmesi için ('storage' olayı yalnızca diğer sekmelerde tetiklenir)
      window.dispatchEvent(new Event('releaf:user-updated'));
    }
  },

  isAuthenticated: () => !!readSession(TOKEN_KEY),

  // Şifre değişince diğer cihazların oturumu kapanır; bu cihaz yeni token ile devam eder
  updateToken: (token) => {
    const storage = localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage;
    storage.setItem(TOKEN_KEY, token);
  },

  resendVerification: () => apiClient.post('/auth/resend-verification'),
  verifyEmail: (code) => apiClient.post('/auth/verify-email', { code }),
  changeEmail: (newEmail, password) => apiClient.post('/auth/change-email', { newEmail, password }),
  confirmEmailChange: (code) => apiClient.post('/auth/confirm-email-change', { code }),
  forgotPassword: (email) => apiClient.post('/auth/forgot-password', { email }),
  resetPassword: (email, code, newPassword) => apiClient.post('/auth/reset-password', { email, code, newPassword }),
};

// Etkinlik servisleri
export const eventService = {
  getAllEvents: () => apiClient.get('/events'),
  getUpcomingEvents: () => apiClient.get('/events'),
  getEventById: (id) => apiClient.get(`/events/${id}`),
  createEvent: (eventData) => apiClient.post('/events', eventData),
  updateEvent: (id, eventData) => apiClient.put(`/events/${id}`, eventData),
  deleteEvent: (id) => apiClient.delete(`/events/${id}`),
  // Kullanıcı kimliği token içinden alınır
  joinEvent: (eventId) => apiClient.post(`/events/${eventId}/join`),
  leaveEvent: (eventId) => apiClient.post(`/events/${eventId}/leave`),
  getUserEvents: (userId) => apiClient.get(`/events/users/${userId}/events`),
  getUserPoints: (userId) => apiClient.get(`/events/users/${userId}/points`),
  getCompletedEvents: () => apiClient.get('/events/completed'),
  completeEvent: (eventId) => apiClient.patch(`/events/${eventId}/complete`),
  // phase: 'before' | 'after' | 'general' (önce/sonra etiketi); verilmezse fotoğrafın türü değişmez
  addMediaToEvent: (eventId, mediaId, phase) =>
    apiClient.post(`/events/${eventId}/media/${mediaId}`, null, { params: phase ? { phase } : undefined }),
  updateMediaPhase: (eventId, mediaId, phase) =>
    apiClient.patch(`/events/${eventId}/media/${mediaId}/phase`, { phase }),
  // Organizatörün seçtiği önce/sonra vitrin çifti; null o tarafı temizler
  updateShowcase: (eventId, beforeMediaId, afterMediaId) =>
    apiClient.put(`/events/${eventId}/showcase`, { beforeMediaId, afterMediaId }),
  // Dosyayı doğrudan etkinliğe yükler (backend dosyayı kaydedip etkinliğe bağlar)
  uploadEventMedia: (eventId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post(`/events/${eventId}/media`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  getEventMedia: (eventId) => apiClient.get(`/events/${eventId}/media`),
  getEventParticipants: (eventId) => apiClient.get(`/events/${eventId}/participants`),
};

// Kullanıcı profil servisleri
export const userService = {
  getUserProfile: (userId) => apiClient.get(`/User/${userId}`),
  // Ad, soyad, kısa tanıtım ve şehir güncellenir. E-posta buradan değişmez (authService.changeEmail)
  updateProfile: (userId, { name, surname, email, bio, city }) =>
    apiClient.put(`/User/${userId}`, { userId: Number(userId), name, surname, email, bio, city }),
  // Fotoğrafı yükleyip doğrudan profil fotoğrafı yapar
  uploadProfileImage: (userId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post(`/User/${userId}/upload?setAsProfileImage=true`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  deleteAccount: (userId) => apiClient.delete(`/User/${userId}`),
  changePassword: (userId, data) =>
    apiClient.put(`/User/${userId}/password`, {
      currentPassword: data.currentPassword,
      newPassword: data.newPassword,
    }),
};

// Kuruluş servisleri (belediye, STK, şirket)
export const organizationService = {
  list: (params = {}) => apiClient.get('/organizations', { params }),
  mine: () => apiClient.get('/organizations/mine'),
  // { canApprove, items }: platform yöneticisi tüm bekleyenleri, herkes kendi bekleyen ve reddedilenlerini görür
  pending: () => apiClient.get('/organizations/pending'),
  approve: (slug) =>
    apiClient.patch(`/organizations/${encodeURIComponent(slug)}/verification`, { isVerified: true }),
  reject: (slug, reason) =>
    apiClient.patch(`/organizations/${encodeURIComponent(slug)}/verification`, { isVerified: false, reason }),
  sendOfficialEmail: (slug) => apiClient.post(`/organizations/${encodeURIComponent(slug)}/official-email`),
  verifyOfficialEmail: (token) => apiClient.post('/organizations/verify-official-email', { token }),
  get: (slug) => apiClient.get(`/organizations/${encodeURIComponent(slug)}`),
  getEvents: (slug) => apiClient.get(`/organizations/${encodeURIComponent(slug)}/events`),
  create: (data) => apiClient.post('/organizations', data),
  update: (slug, data) => apiClient.put(`/organizations/${encodeURIComponent(slug)}`, data),
  remove: (slug) => apiClient.delete(`/organizations/${encodeURIComponent(slug)}`),
  addMember: (slug, email, role = 'admin') =>
    apiClient.post(`/organizations/${encodeURIComponent(slug)}/members`, { email, role }),
  removeMember: (slug, userId) =>
    apiClient.delete(`/organizations/${encodeURIComponent(slug)}/members/${userId}`),
};

// Rozet servisleri
export const badgeService = {
  getUserBadges: (userId) => apiClient.get(`/Badge/user/${userId}`),
};

// Vatandaş gözlemleri (kirlilik fotoğrafları); yalnızca kişinin kendi gözlemleri
export const observationService = {
  getMine: () => apiClient.get('/observations/mine'),
};

// Medya servisleri
export const mediaService = {
  uploadMedia: async (userId, formData, setAsProfileImage = false) => {
    const url = `/User/${userId}/upload${setAsProfileImage ? '?setAsProfileImage=true' : ''}`;
    const response = await apiClient.post(url, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    if (response.status === 201 || response.status === 200) {
      if (!response.data.mediaId && response.data.id) {
        response.data.mediaId = response.data.id;
      }
      if (response.data.filePath) {
        response.data.filePath = resolveMediaUrl(response.data.filePath);
      }
    }
    return response;
  },

  getMediaById: (mediaId) => apiClient.get(`/Media/${mediaId}`),
  getUserMedia: (userId) => apiClient.get(`/Media/user/${userId}`),
  deleteMedia: (mediaId) => apiClient.delete(`/Media/${mediaId}`),
};

// Kullanıcının katıldığı etkinliklerin tarayıcıdaki kopyası
export const localStorageService = {
  getUserEvents: (userId) => {
    try {
      return JSON.parse(localStorage.getItem(`user_events_${userId}`)) || [];
    } catch {
      return [];
    }
  },

  saveUserEvents: (userId, events) => {
    const key = `user_events_${userId}`;
    const oldValue = localStorage.getItem(key);
    const newValue = JSON.stringify(events);
    localStorage.setItem(key, newValue);
    // Diğer bileşenlerin haberdar olması için storage olayını tetikle
    window.dispatchEvent(
      new StorageEvent('storage', { key, newValue, oldValue, storageArea: localStorage })
    );
  },

  addUserEvent: (userId, event) => {
    const events = localStorageService.getUserEvents(userId);
    const existingIndex = events.findIndex((e) => e.eventId === event.eventId);
    if (existingIndex >= 0) {
      events[existingIndex] = { ...events[existingIndex], ...event };
    } else {
      events.unshift(event);
    }
    localStorageService.saveUserEvents(userId, events);
    return events;
  },

  removeUserEvent: (userId, eventId) => {
    const events = localStorageService
      .getUserEvents(userId)
      .filter((event) => event.eventId !== eventId);
    localStorageService.saveUserEvents(userId, events);
    return events;
  },

  getLastJoinedEvent: (userId) => {
    const events = localStorageService.getUserEvents(userId);
    if (events.length === 0) return null;
    return events.sort((a, b) => new Date(b.joinDate) - new Date(a.joinDate))[0];
  },
};

const api = {
  auth: authService,
  event: eventService,
  media: mediaService,
  user: userService,
  organization: organizationService,
  localStorage: localStorageService,
};

export default api;
