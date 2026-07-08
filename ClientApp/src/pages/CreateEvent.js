import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';

const CreateEvent = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Haritadan gelen konum
  const eventLocation = location.state?.location || null;
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    eventDate: '',
    eventTime: '',
    location: '', // Adres veya açıklama
    latitude: eventLocation?.latitude || null,
    longitude: eventLocation?.longitude || null,
    eventType: 'temizlik'
  });

  useEffect(() => {
    // Konum bilgisi yoksa kullanıcıyı ana sayfaya yönlendir
    if (!eventLocation) {
      navigate('/');
    }
    // Konum bilgisi varsa form alanını güncelle
    if (eventLocation) {
      setFormData(prev => ({
        ...prev,
        latitude: eventLocation.latitude,
        longitude: eventLocation.longitude
      }));
    }
  }, [eventLocation, navigate]);

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseInt(value) : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    try {
      // Zorunlu alanlar kontrolü
      if (!formData.title || !formData.description || !formData.eventDate || !formData.latitude || !formData.longitude) {
        throw new Error('Lütfen gerekli alanları doldurun ve haritadan bir konum seçin.');
      }
      // API'ye etkinlik oluşturma isteği gönder
      const eventData = {
        title: formData.title,
        description: formData.description,
        eventDate: new Date(`${formData.eventDate}T${formData.eventTime || '00:00'}`),
        location: formData.location,
        latitude: formData.latitude,
        longitude: formData.longitude,
        isCompleted: false,
        mediaList: [], // Boş MediaList ekle
        participants: [] // Boş Participants ekle
      };
      
      console.log('Gönderilen veri:', eventData);
      
      // Mock yerine gerçek API kullanımı
      const response = await api.event.createEvent(eventData);
      console.log('API yanıtı:', response.data);
      
      setSuccessMessage('Etkinlik başarıyla oluşturuldu!');
      setTimeout(() => { navigate('/'); }, 2000);
    } catch (error) {
      console.error('Etkinlik oluşturma hatası:', error);
      setError(error.response?.data?.message || 'Etkinlik oluşturulurken bir hata oluştu.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => { navigate('/'); };

  // Etkinlik türleri
  const eventTypes = [
    { value: 'temizlik', label: 'Çevre Temizliği' },
    { value: 'agaclandirma', label: 'Ağaçlandırma' },
    { value: 'egitim', label: 'Çevre Eğitimi' },
    { value: 'geridonusum', label: 'Geri Dönüşüm' },
    { value: 'diger', label: 'Diğer' }
  ];

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-md p-6">
        <h1 className="text-2xl font-bold text-green-600 mb-6">Yeni Etkinlik Oluştur</h1>

        {successMessage && (
          <div className="mb-6 p-4 bg-green-100 border border-green-400 text-green-700 rounded">
            {successMessage}
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
              Etkinlik Başlığı*
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 text-lg"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="eventType" className="block text-sm font-medium text-gray-700 mb-1">
                Etkinlik Türü*
              </label>
              <select
                id="eventType"
                name="eventType"
                value={formData.eventType}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                required
              >
                {eventTypes.map(type => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="eventDate" className="block text-sm font-medium text-gray-700 mb-1">
                Etkinlik Tarihi*
              </label>
              <input
                type="date"
                id="eventDate"
                name="eventDate"
                value={formData.eventDate}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                required
              />
            </div>

            <div>
              <label htmlFor="eventTime" className="block text-sm font-medium text-gray-700 mb-1">
                Etkinlik Saati
              </label>
              <input
                type="time"
                id="eventTime"
                name="eventTime"
                value={formData.eventTime}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>

            <div>
              <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-1">Adres Detayı</label>
              <input
                type="text"
                id="location"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="Ör: Atatürk Parkı, Gazi Caddesi"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>

            <div>
              <label htmlFor="latitude" className="block text-sm font-medium text-gray-700 mb-1">Enlem (Latitude)*</label>
              <input
                type="text"
                id="latitude"
                name="latitude"
                value={formData.latitude}
                readOnly
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 focus:outline-none focus:ring-2 focus:ring-green-500"
                required
              />
            </div>

            <div>
              <label htmlFor="longitude" className="block text-sm font-medium text-gray-700 mb-1">Boylam (Longitude)*</label>
              <input
                type="text"
                id="longitude"
                name="longitude"
                value={formData.longitude}
                readOnly
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 focus:outline-none focus:ring-green-500"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
              Etkinlik Açıklaması*
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="5"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
              required
            ></textarea>
          </div>

          <div className="flex justify-end space-x-4">
            <button
              type="button"
              onClick={handleCancel}
              className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:bg-gray-400"
            >
              {isLoading ? 'Oluşturuluyor...' : 'Etkinlik Oluştur'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateEvent; 