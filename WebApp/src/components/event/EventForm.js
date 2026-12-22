import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EVENT_TYPES } from '../../utils/constants';
import { apiErrorMessage } from '../../utils/apiError';
import { getMyOrganizations } from '../../utils/organizations';
import VerifiedBadge from '../org/VerifiedBadge';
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

// Backend'in döndürdüğü hata yanıtını seçili dilde okunabilir metne çevirir.
// İkinci parametre, mesaj çevrilemezse gösterilecek metnin çeviri anahtarıdır.
export const getApiErrorMessage = apiErrorMessage;

// Etkinlik oluşturma ve düzenleme sayfalarının ortak formu
const EventForm = ({ initialValues, submitLabel, submittingLabel, onSubmit, onCancel, children }) => {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    title: '',
    description: '',
    eventDate: '',
    eventTime: '',
    location: '',
    eventType: 'temizlik',
    latitude: null,
    longitude: null,
    organizationId: '',
    ...initialValues,
  });
  // Kişinin yöneticisi olduğu kuruluşlar: varsa etkinlik kuruluş adına açılabilir
  const [myOrgs, setMyOrgs] = useState([]);

  // Onay bekleyen kuruluş adına etkinlik açılamaz; düzenlenen etkinliğin mevcut kuruluşu listede kalır
  const initialOrgId = initialValues?.organizationId;
  useEffect(() => {
    let active = true;
    getMyOrganizations().then(
      (orgs) => active && setMyOrgs(orgs.filter((o) => o.isVerified || o.organizationId === initialOrgId))
    );
    return () => {
      active = false;
    };
  }, [initialOrgId]);

  const selectedOrg = myOrgs.find((o) => String(o.organizationId) === String(form.organizationId));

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
      setError(t('eventForm.pickLocation'));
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
        organizationId: form.organizationId ? Number(form.organizationId) : null,
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'eventForm.saveFailed'));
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

      {myOrgs.length > 0 && (
        <div>
          <label htmlFor="organizationId" className="field-label">
            {t('eventForm.organizer')}
          </label>
          <select id="organizationId" name="organizationId" value={form.organizationId ?? ''} onChange={handleChange} className={inputClass}>
            <option value="">{t('eventForm.organizerMe')}</option>
            {myOrgs.map((org) => (
              <option key={org.organizationId} value={org.organizationId}>
                {org.name}
              </option>
            ))}
          </select>
          <p className="mt-1 flex items-center gap-1.5 text-caption text-ink-muted">
            {selectedOrg ? (
              <>
                {selectedOrg.isVerified && <VerifiedBadge size={14} />}
                {t('eventForm.organizerOrgHint', { org: selectedOrg.name })}
              </>
            ) : (
              t('eventForm.organizerMeHint')
            )}
          </p>
        </div>
      )}

      <div>
        <label htmlFor="title" className="field-label">
          {t('eventForm.title')}*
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
            {t('eventForm.type')}*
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
            {t('eventForm.address')}*
          </label>
          <input
            type="text"
            id="location"
            name="location"
            value={form.location}
            onChange={handleChange}
            placeholder={t('eventForm.addressPlaceholder')}
            className={inputClass}
            required
          />
        </div>

        <div>
          <label htmlFor="eventDate" className="field-label">
            {t('eventForm.date')}*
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
            {t('eventForm.time')}*
          </label>
          <input type="time" id="eventTime" name="eventTime" value={form.eventTime} onChange={handleChange} className={inputClass} required />
        </div>
      </div>

      <div>
        <span className="field-label">{t('eventForm.location')}*</span>
        <LocationPicker
          value={{ latitude: form.latitude, longitude: form.longitude }}
          onChange={(loc) => setForm((prev) => ({ ...prev, ...loc }))}
        />
      </div>

      <div>
        <label htmlFor="description" className="field-label">
          {t('eventForm.description')}*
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
          {t('common.cancel')}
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
