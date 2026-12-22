import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ORG_TYPES, getCountryOptions } from '../../utils/organizations';
import { apiErrorMessage } from '../../utils/apiError';

// Kuruluş oluşturma ve düzenleme formu. noteRequired: onay bekleyen başvuruda kanıt notu zorunludur
const OrganizationForm = ({ initialValues, submitLabel, submittingLabel, noteRequired = false, onSubmit, onCancel }) => {
  const { t, i18n } = useTranslation();
  const [form, setForm] = useState({
    name: '',
    type: 'municipality',
    description: '',
    website: '',
    countryCode: '',
    city: '',
    applicationNote: '',
    officialEmail: '',
    ...initialValues,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  // Ülke adları seçili dilde
  const countries = useMemo(() => getCountryOptions(), [i18n.resolvedLanguage]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    let website = form.website.trim();
    if (website && !/^https?:\/\//i.test(website)) website = `https://${website}`;
    try {
      setSubmitting(true);
      await onSubmit({
        name: form.name.trim(),
        type: form.type,
        description: form.description.trim() || null,
        website: website || null,
        countryCode: form.countryCode || null,
        city: form.city.trim() || null,
        applicationNote: form.applicationNote.trim() || null,
        officialEmail: form.officialEmail.trim() || null,
      });
    } catch (err) {
      setError(apiErrorMessage(err, 'orgForm.saveFailed'));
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
        <label htmlFor="org-name" className="field-label">
          {t('orgForm.name')}*
        </label>
        <input id="org-name" name="name" value={form.name} onChange={handleChange} maxLength={100} minLength={2} required className="input" />
      </div>

      <fieldset>
        <legend className="field-label">{t('orgForm.type')}*</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ORG_TYPES.map((ot) => (
            <label
              key={ot.value}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${
                form.type === ot.value ? 'border-primary bg-forest-50' : 'border-line hover:bg-forest-50'
              }`}
            >
              <input
                type="radio"
                name="type"
                value={ot.value}
                checked={form.type === ot.value}
                onChange={handleChange}
                className="mt-1 h-4 w-4 accent-primary"
              />
              <span>
                <span className="block text-label text-ink">{ot.label}</span>
                <span className="block text-caption text-ink-muted">{t(`orgForm.typeHints.${ot.value}`)}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label htmlFor="org-country" className="field-label">
            {t('orgForm.country')}
          </label>
          <select id="org-country" name="countryCode" value={form.countryCode || ''} onChange={handleChange} className="input">
            <option value="">{t('orgForm.countryPlaceholder')}</option>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="org-city" className="field-label">
            {t('orgForm.city')}
          </label>
          <input id="org-city" name="city" value={form.city || ''} onChange={handleChange} maxLength={80} className="input" />
        </div>
      </div>

      <div>
        <label htmlFor="org-website" className="field-label">
          {t('orgForm.website')}
        </label>
        <input
          id="org-website"
          name="website"
          type="text"
          inputMode="url"
          value={form.website || ''}
          onChange={handleChange}
          maxLength={200}
          placeholder="https://"
          className="input"
        />
      </div>

      <div>
        <label htmlFor="org-description" className="field-label">
          {t('orgForm.description')}
        </label>
        <textarea
          id="org-description"
          name="description"
          rows={5}
          maxLength={2000}
          value={form.description || ''}
          onChange={handleChange}
          placeholder={t('orgForm.descriptionPlaceholder')}
          className="input h-auto py-2"
        />
      </div>

      <section className="rounded-xl border border-line p-4 space-y-4" aria-labelledby="org-proof-title">
        <div>
          <h2 id="org-proof-title" className="text-label text-ink">
            {t('orgForm.proofTitle')}
          </h2>
          <p className="mt-1 text-caption text-ink-muted">{t('orgForm.proofHint')}</p>
        </div>
        <div>
          <label htmlFor="org-official-email" className="field-label">
            {t('orgForm.officialEmail')}
          </label>
          <input
            id="org-official-email"
            name="officialEmail"
            type="email"
            value={form.officialEmail}
            onChange={handleChange}
            maxLength={100}
            aria-describedby="org-official-email-hint"
            className="input"
          />
          <p id="org-official-email-hint" className="mt-1 text-caption text-ink-muted">
            {t('orgForm.officialEmailHint')}
          </p>
        </div>
        <div>
          <label htmlFor="org-note" className="field-label">
            {t('orgForm.note')}
            {noteRequired && '*'}
          </label>
          <textarea
            id="org-note"
            name="applicationNote"
            rows={4}
            maxLength={1000}
            required={noteRequired}
            value={form.applicationNote}
            onChange={handleChange}
            placeholder={t('orgForm.notePlaceholder')}
            className="input h-auto py-2"
          />
        </div>
      </section>

      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
        <button type="button" onClick={onCancel} className="btn btn-secondary">
          {t('common.cancel')}
        </button>
        <button type="submit" disabled={submitting} className="btn btn-primary">
          {submitting ? submittingLabel : submitLabel}
        </button>
      </div>
    </form>
  );
};

export default OrganizationForm;
