import React from 'react';
import { useTranslation } from 'react-i18next';

const inputClass =
  'input';

const FIELDS = [
  { name: 'name', labelKey: 'profileForm.name', type: 'text', required: true, maxLength: 50 },
  { name: 'surname', labelKey: 'profileForm.surname', type: 'text', required: true, maxLength: 50 },
  { name: 'email', labelKey: 'profileForm.email', type: 'email', required: true, maxLength: 50 },
  { name: 'city', labelKey: 'profileForm.city', type: 'text', required: false, maxLength: 50 },
];

// Ad, soyad, e-posta, şehir ve kısa tanıtım düzenleme formu
const ProfileEditForm = ({ formData, onChange, onSubmit, onCancel }) => {
  const { t } = useTranslation();
  return (
  <form onSubmit={onSubmit} className="space-y-4">
    {FIELDS.map(({ name, labelKey, type, required, maxLength }) => (
      <div key={name}>
        <label htmlFor={name} className="field-label">
          {t(labelKey)}
        </label>
        <input
          type={type}
          id={name}
          name={name}
          value={formData[name] || ''}
          onChange={onChange}
          className={inputClass}
          required={required}
          maxLength={maxLength}
        />
      </div>
    ))}

    <div>
      <label htmlFor="bio" className="field-label">
        {t('profileForm.bio')}
      </label>
      <textarea
        id="bio"
        name="bio"
        rows={3}
        maxLength={300}
        value={formData.bio || ''}
        onChange={onChange}
        className={`${inputClass} h-auto py-2`}
        placeholder={t('profileForm.bioPlaceholder')}
      />
      <p className="text-caption text-ink-muted mt-1 text-right tabular-nums">{(formData.bio || '').length}/300</p>
    </div>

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
        className="btn btn-primary"
      >
        {t('editEvent.submit')}
      </button>
    </div>
  </form>
  );
};

export default ProfileEditForm;
