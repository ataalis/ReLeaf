import React, { useState } from 'react';
import { EVENT_TYPES } from '../../utils/constants';
import LocationPicker from './LocationPicker';

const inputClass =
  'input';

const TITLE_MAX = 50; // Backend'deki sınır
const MAX_YEARS_AHEAD = 3; // Backend'deki sınır (MaxYearsAhead)

const pad = (n) => String(n).padStart(2, '0');

// Yerel saate göre tarih alanının beklediği biçim: 2026-12-17
export const toDateInputValue = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

// Bugünden en fazla MAX_YEARS_AHEAD yıl sonrası seçilebilir. Düzenlenen etkinliğin
// mevcut tarihi bu aralığın dışındaysa diğer alanlar yine kaydedilebilsin diye aralık genişler.
const getDateLimits = (currentDate) => {
  const today = new Date();
  const min = toDateInputValue(today);
  const max = toDateInputValue(new Date(today.getFullYear() + MAX_YEARS_AHEAD, today.getMonth(), today.getDate()));
  return {
    min: currentDate && currentDate < min ? currentDate : min,
    max: currentDate && currentDate > max ? currentDate : max,
  };
};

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
const EventForm = ({ initialValues, submitLabel, submittingLabel, onSubmit, onCancel, children }) => {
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
  const [dateLimits] = useState(() => getDateLimits(initialValues?.eventDate));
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
        eventDate: new Date(`${form.eventDate}T${form.eventTime}`),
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
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <div>
        <label htmlFor="title" className="field-label">
          Etkinlik başlığı*
        </label>
        <input
          type="text"
          id="title"
          name="title"
          value={form.title}
          onChange={handleChange}
          maxLength={TITLE_MAX}
          className={inputClass}
          required
        />
        <p className="mt-1 text-caption text-ink-muted text-right tabular-nums">
          {form.title.length}/{TITLE_MAX}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label htmlFor="eventType" className="field-label">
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
          <label htmlFor="location" className="field-label">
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
          <label htmlFor="eventDate" className="field-label">
            Etkinlik Tarihi*
          </label>
          <input
            type="date"
            id="eventDate"
            name="eventDate"
            value={form.eventDate}
            onChange={handleChange}
            min={dateLimits.min}
            max={dateLimits.max}
            className={inputClass}
            required
          />
        </div>

        <div>
          <label htmlFor="eventTime" className="field-label">
            Etkinlik Saati*
          </label>
          <input type="time" id="eventTime" name="eventTime" value={form.eventTime} onChange={handleChange} className={inputClass} required />
        </div>
      </div>

      <div>
        <span className="field-label">Konum*</span>
        <LocationPicker
          value={{ latitude: form.latitude, longitude: form.longitude }}
          onChange={(loc) => setForm((prev) => ({ ...prev, ...loc }))}
        />
      </div>

      <div>
        <label htmlFor="description" className="field-label">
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

      {/* Sayfaya özel ek alanlar (ör. oluşturma sayfasındaki fotoğraf seçimi) */}
      {children}

      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="btn btn-secondary"
        >
          Vazgeç
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="btn btn-primary"
        >
          {submitting ? submittingLabel : submitLabel}
        </button>
      </div>
    </form>
  );
};

export default EventForm;
