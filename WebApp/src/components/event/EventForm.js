import React, { useState } from 'react';
import { EVENT_TYPES } from '../../utils/constants';
import LocationPicker from './LocationPicker';

const inputClass =
  'w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500';

const TITLE_MAX = 50; // Backend'deki sınır

// Backend'in döndürdüğü hata yanıtını okunabilir metne çevirir
export const getApiErrorMessage = (error, fallback) => {
  const data = error?.response?.data;
  if (data?.errors?.length) {
    const details = data.errors.flatMap((e) => e.errors || []).join(' ');
    return `${data.message || fallback} ${details}`.trim();
  }
  if (typeof data === 'string' && data) return data;
  return data?.message || error?.message || fallback;
};

// Etkinlik oluşturma ve düzenleme sayfalarının ortak formu
const EventForm = ({ initialValues, submitLabel, submittingLabel, onSubmit, onCancel }) => {
  const [form, setForm] = useState({
    title: '',
    description: '',
    eventDate: '',
    eventTime: '',
    location: '',
    eventType: 'temizlik',
    latitude: null,
    longitude: null,
    ...initialValues,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.latitude == null || form.longitude == null) {
      setError('Lütfen haritadan etkinliğin konumunu seçin.');
      return;
    }

    try {
      setSubmitting(true);
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        eventDate: new Date(`${form.eventDate}T${form.eventTime || '00:00'}`),
        location: form.location.trim(),
        eventType: form.eventType,
        latitude: form.latitude,
        longitude: form.longitude,
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Etkinlik kaydedilirken bir hata oluştu.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-4 bg-red-100 border border-red-400 text-red-700 rounded" role="alert">
          {error}
        </div>
      )}

      <div>
        <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
          Etkinlik Başlığı*
        </label>
        <input
          type="text"
          id="title"
          name="title"
          value={form.title}
          onChange={handleChange}
          maxLength={TITLE_MAX}
          className={`${inputClass} text-lg`}
          required
        />
        <p className="mt-1 text-xs text-gray-400 text-right">
          {form.title.length}/{TITLE_MAX}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label htmlFor="eventType" className="block text-sm font-medium text-gray-700 mb-1">
            Etkinlik Türü*
          </label>
          <select id="eventType" name="eventType" value={form.eventType} onChange={handleChange} className={inputClass} required>
            {EVENT_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-1">
            Adres*
          </label>
          <input
            type="text"
            id="location"
            name="location"
            value={form.location}
            onChange={handleChange}
            placeholder="Ör: Atatürk Parkı, Gazi Caddesi"
            className={inputClass}
            required
          />
        </div>

        <div>
          <label htmlFor="eventDate" className="block text-sm font-medium text-gray-700 mb-1">
            Etkinlik Tarihi*
          </label>
          <input type="date" id="eventDate" name="eventDate" value={form.eventDate} onChange={handleChange} className={inputClass} required />
        </div>

        <div>
          <label htmlFor="eventTime" className="block text-sm font-medium text-gray-700 mb-1">
            Etkinlik Saati
          </label>
          <input type="time" id="eventTime" name="eventTime" value={form.eventTime} onChange={handleChange} className={inputClass} />
        </div>
      </div>

      <div>
        <span className="block text-sm font-medium text-gray-700 mb-1">Konum*</span>
        <LocationPicker
          value={{ latitude: form.latitude, longitude: form.longitude }}
          onChange={(loc) => setForm((prev) => ({ ...prev, ...loc }))}
        />
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
          Etkinlik Açıklaması*
        </label>
        <textarea
          id="description"
          name="description"
          value={form.description}
          onChange={handleChange}
          rows="5"
          className={inputClass}
          required
        />
      </div>

      <div className="flex justify-end space-x-4">
        <button
          type="button"
          onClick={onCancel}
          className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500"
        >
          İptal
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-2 bg-brand-600 text-white rounded-md hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500 disabled:bg-gray-400"
        >
          {submitting ? submittingLabel : submitLabel}
        </button>
      </div>
    </form>
  );
};

export default EventForm;
