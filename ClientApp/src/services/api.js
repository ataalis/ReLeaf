import axios from 'axios';

// API için temel URL
const API_URL = 'http://localhost:5000/api';

// Axios instance oluşturuyoruz
const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'Access-Control-Allow-Origin': '*',
  },
  withCredentials: false // CORS istekleri için false olarak değiştirildi
});

// Loglama fonksiyonu
const logApiCall = (method, url, data = null, error = null) => {
  const timestamp = new Date().toISOString();
  
  // Geliştirme ortamında olduğumuzda log işlemleri
  if (process.env.NODE_ENV === 'development') {
    if (error) {
      console.error(`[${timestamp}] ${method} ${url} - HATA:`, 
        error.response ? 
        `${error.response.status} ${error.response.statusText} - ${JSON.stringify(error.response.data)}` : 
        error.message);
    } else {
      console.log(`[${timestamp}] ${method} ${url}${data ? ` - DATA: ${JSON.stringify(data)}` : ''}`);
    }
  }
};

// Request interceptor - her istekte token kontrolü
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    
    // İstek detaylarını logla
    logApiCall(config.method.toUpperCase(), config.url, config.data);
    
    return config;
  },
  (error) => {
    // İstek hatalarını logla
    logApiCall('REQUEST', error.config?.url || 'Bilinmeyen URL', null, error);
    return Promise.reject(error);
  }
);

// Response interceptor - token süresi dolduğunda
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Yanıt hatalarını logla
    logApiCall(
      error.config?.method?.toUpperCase() || 'RESPONSE', 
      error.config?.url || 'Bilinmeyen URL', 
      null, 
      error
    );
    
    if (error.response && error.response.status === 401) {
      // Token geçersiz veya süresi dolmuş
      console.error('401 Unauthorized: Oturum sonlandırıldı, yeniden giriş yapınız');
      authService.logout();
      window.location.href = '/login';
    }
    
    return Promise.reject(error);
  }
);

// Kullanıcı kimlik doğrulama servisi
export const authService = {
  // Kullanıcı kaydı
  register: async (userData) => {
    try {
      const response = await apiClient.post('/auth/register', userData);
      return response;
    } catch (error) {
      throw error;
    }
  },

  // Kullanıcı girişi
  login: async (email, password) => {
    try {
      const response = await apiClient.post('/auth/login', { email, password });
      if (response.data && response.data.token) {
        localStorage.setItem('auth_token', response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
      }
      return response;
    } catch (error) {
      throw error;
    }
  },

  // Kullanıcı çıkışı
  logout: () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
  },

  // Mevcut kullanıcıyı al
  getCurrentUser: () => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      return JSON.parse(userStr);
    }
    return null;
  },

  // Token var mı kontrol et
  isAuthenticated: () => {
    return !!localStorage.getItem('auth_token');
  },
};

// Etkinlik servisleri
export const eventService = {
  // Tüm etkinlikleri getir
  getAllEvents: async () => {
    try {
      const response = await apiClient.get('/events');
      return response;
    } catch (error) {
      throw error;
    }
  },

  // Yaklaşan etkinlikleri getir
  getUpcomingEvents: async () => {
    try {
      const response = await apiClient.get('/events');
      return response;
    } catch (error) {
      throw error;
    }
  },

  // Etkinlik detayı
  getEventById: async (id) => {
    try {
      const response = await apiClient.get(`/events/${id}`);
      return response;
    } catch (error) {
      throw error;
    }
  },

  // Yeni etkinlik oluştur
  createEvent: async (eventData) => {
    try {
      const response = await apiClient.post('/events', eventData);
      return response;
    } catch (error) {
      throw error;
    }
  },

  // Etkinlik güncelle
  updateEvent: async (id, eventData) => {
    try {
      const response = await apiClient.put(`/events/${id}`, eventData);
      return response;
    } catch (error) {
      throw error;
    }
  },

  // Etkinlik sil
  deleteEvent: async (id) => {
    try {
      const response = await apiClient.delete(`/events/${id}`);
      return response;
    } catch (error) {
      throw error;
    }
  },

  // Etkinliğe katıl
  joinEvent: async (eventId, userId) => {
    try {
      const response = await apiClient.post(`/events/${eventId}/join`);
      return response;
    } catch (error) {
      throw error;
    }
  },

  // Etkinlikten ayrıl
  leaveEvent: async (eventId, userId) => {
    try {
      const response = await apiClient.post(`/events/${eventId}/leave`);
      return response;
    } catch (error) {
      throw error;
    }
  },
  
  // Kullanıcının katıldığı etkinlikleri getir
  getUserEvents: async (userId) => {
    try {
      const response = await apiClient.get(`/events/users/${userId}/events`);
      return response;
    } catch (error) {
      throw error;
    }
  },

  // Tamamlanmış etkinlikleri getir
  getCompletedEvents: async () => {
    try {
      const response = await apiClient.get('/events/completed');
      return response;
    } catch (error) {
      throw error;
    }
  },

  // Etkinliği tamamla
  completeEvent: async (eventId) => {
    try {
      const response = await apiClient.patch(`/events/${eventId}/complete`);
      return response;
    } catch (error) {
      throw error;
    }
  },

  // Etkinliğe medya ekle
  addMediaToEvent: async (eventId, mediaId) => {
    try {
      const response = await apiClient.post(`/events/${eventId}/media/${mediaId}`);
      return response;
    } catch (error) {
      throw error;
    }
  },

  // Etkinliğin medyalarını getir
  getEventMedia: async (eventId) => {
    try {
      const response = await apiClient.get(`/events/${eventId}/media`);
      return response;
    } catch (error) {
      throw error;
    }
  },

  // Etkinliğin katılımcılarını getir
  getEventParticipants: async (eventId) => {
    try {
      const response = await apiClient.get(`/events/${eventId}/participants`);
      return response;
    } catch (error) {
      throw error;
    }
  },
};

// Kullanıcı profil servisleri
export const userService = {
  // Kullanıcı profili
  getUserProfile: async (userId) => {
    try {
      console.log(`Kullanıcı profili isteniyor: UserId: ${userId}`);
      const response = await apiClient.get(`/User/${userId}`);
      console.log('Kullanıcı profili yüklendi:', response.data);
      return response;
    } catch (error) {
      console.error('Kullanıcı profili getirme hatası:', error);
      console.error('Hata detayları:', error.response ? {
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data
      } : 'Yanıt detayı yok');
      throw error;
    }
  },

  // Profil güncelleme
  updateProfile: async (userId, userData) => {
    try {
      const response = await apiClient.put(`/User/${userId}`, userData);
      return response;
    } catch (error) {
      console.error('Profil güncelleme hatası:', error);
      throw error;
    }
  },

  // Şifre değişikliği
  changePassword: async (userId, data) => {
    try {
      const response = await apiClient.put(`/User/${userId}/password`, {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
      return response;
    } catch (error) {
      console.error('Şifre değiştirme hatası:', error);
      throw error;
    }
  },
};

// Medya servisleri
export const mediaService = {
  uploadMedia: async (userId, formData, setAsProfileImage = false) => {
    try {
      console.log('Medya yükleniyor - Kullanıcı ID:', userId, 'Profil resmi mi:', setAsProfileImage);
      
      const url = `/User/${userId}/upload${setAsProfileImage ? '?setAsProfileImage=true' : ''}`;
      
      // Request Log
      console.log('Medya yükleme URL:', API_URL + url);
      
      const response = await apiClient.post(url, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Accept': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      });
      
      console.log('Medya yükleme yanıtı:', response.status, response.statusText);
      console.log('Yanıt veri yapısı:', JSON.stringify(response.data));
      
      // Backendden gelen yanıtı işle
      if (response.status === 201 || response.status === 200) {
        // Eğer mediaId yoksa, mediaId alanını ekle
        if (!response.data.mediaId && response.data.id) {
          response.data.mediaId = response.data.id;
        }
        
        // FilePath düzeltmesi
        if (response.data.filePath) {
          const baseUrl = 'http://localhost:5000';
          response.data.filePath = response.data.filePath.startsWith('http') 
            ? response.data.filePath 
            : `${baseUrl}${response.data.filePath}`;
          console.log('Düzeltilmiş dosya yolu:', response.data.filePath);
        }
      }
      
      return response;
    } catch (error) {
      console.error('Medya yükleme hatası:', error);
      console.error('Hata detayları:', error.response ? {
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data
      } : 'Yanıt detayı yok');
      throw error;
    }
  },
  
  getMediaById: async (mediaId) => {
    try {
      const response = await apiClient.get(`/Media/${mediaId}`);
      return response;
    } catch (error) {
      console.error('Medya getirme hatası:', error);
      throw error;
    }
  },
  
  getUserMedia: async (userId) => {
    try {
      console.log(`Kullanıcı medyaları isteniyor: UserId: ${userId}`);
      const response = await apiClient.get(`/Media/user/${userId}`);
      console.log('Kullanıcı medyaları yüklendi:', response.data);
      return response;
    } catch (error) {
      console.error('Kullanıcı medyası getirme hatası:', error);
      console.error('Hata detayları:', error.response ? {
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data
      } : 'Yanıt detayı yok');
      throw error;
    }
  },

  deleteMedia: async (mediaId) => {
    try {
      console.log(`Medya silme isteği: MediaID: ${mediaId}`);
      const response = await apiClient.delete(`/Media/${mediaId}`);
      console.log('Medya silme başarılı:', response.status, response.statusText);
      return response;
    } catch (error) {
      console.error('Medya silme hatası:', error);
      console.error('Hata detayları:', error.response ? {
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data
      } : 'Yanıt detayı yok');
      throw error;
    }
  }
};

// LocalStorage servisi
export const localStorageService = {
  // Kullanıcının etkinliklerini getir
  getUserEvents: (userId) => {
    try {
      const events = JSON.parse(localStorage.getItem(`user_events_${userId}`)) || [];
      return events;
    } catch (error) {
      console.error('LocalStorage\'dan kullanıcı etkinlikleri getirilirken hata:', error);
      return [];
    }
  },
  
  // Kullanıcının etkinliklerini kaydet
  saveUserEvents: (userId, events) => {
    try {
      localStorage.setItem(`user_events_${userId}`, JSON.stringify(events));
      // Storage event'ini tetikle
      window.dispatchEvent(new StorageEvent('storage', {
        key: `user_events_${userId}`,
        newValue: JSON.stringify(events),
        oldValue: localStorage.getItem(`user_events_${userId}`),
        storageArea: localStorage
      }));
    } catch (error) {
      console.error('LocalStorage\'a kullanıcı etkinlikleri kaydedilirken hata:', error);
    }
  },
  
  // Kullanıcının etkinliklerine yeni etkinlik ekle
  addUserEvent: (userId, event) => {
    try {
      const events = localStorageService.getUserEvents(userId);
      
      // Etkinlik zaten var mı kontrol et
      const existingEventIndex = events.findIndex(e => e.eventId === event.eventId);
      
      if (existingEventIndex >= 0) {
        // Etkinlik varsa güncelle
        events[existingEventIndex] = { ...events[existingEventIndex], ...event };
      } else {
        // Yoksa başa ekle
        events.unshift(event);
      }
      
      localStorageService.saveUserEvents(userId, events);
      return events;
    } catch (error) {
      console.error('Kullanıcı etkinliğine eklenirken hata:', error);
      return [];
    }
  },
  
  // Kullanıcının etkinliklerinden etkinlik sil
  removeUserEvent: (userId, eventId) => {
    try {
      let events = localStorageService.getUserEvents(userId);
      events = events.filter(event => event.eventId !== eventId);
      localStorageService.saveUserEvents(userId, events);
      return events;
    } catch (error) {
      console.error('Kullanıcı etkinliği silinirken hata:', error);
      return [];
    }
  },
  
  // Kullanıcının son katıldığı etkinliği getir
  getLastJoinedEvent: (userId) => {
    try {
      const events = localStorageService.getUserEvents(userId);
      if (events.length > 0) {
        // Etkinlikleri katılma tarihine göre sırala ve ilkini döndür
        return events.sort((a, b) => new Date(b.joinDate) - new Date(a.joinDate))[0];
      }
      return null;
    } catch (error) {
      console.error('Son katılınan etkinlik getirilirken hata:', error);
      return null;
    }
  }
};

// Tüm servisleri toplu olarak export ediyoruz
const api = {
  auth: authService,
  event: eventService,
  media: mediaService,
  user: userService,
  localStorage: localStorageService,
  
};

export default api;