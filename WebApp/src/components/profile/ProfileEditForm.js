import React from 'react';

const inputClass =
  'input';

const FIELDS = [
  { name: 'name', label: 'Ad', type: 'text', required: true, maxLength: 50 },
  { name: 'surname', label: 'Soyad', type: 'text', required: true, maxLength: 50 },
  { name: 'email', label: 'E-posta', type: 'email', required: true, maxLength: 50 },
  { name: 'city', label: 'Şehir', type: 'text', required: false, maxLength: 50 },
];

// Ad, soyad, e-posta, şehir ve kısa tanıtım düzenleme formu
const ProfileEditForm = ({ formData, onChange, onSubmit, onCancel }) => (
  <form onSubmit={onSubmit} className="space-y-4">
    {FIELDS.map(({ name, label, type, required, maxLength }) => (
      <div key={name}>
        <label htmlFor={name} className="field-label">
          {label}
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
        Hakkımda
      </label>
      <textarea
        id="bio"
        name="bio"
        rows={3}
        maxLength={300}
        value={formData.bio || ''}
        onChange={onChange}
        className={`${inputClass} h-auto py-2`}
        placeholder="Kendini birkaç cümleyle tanıt"
      />
      <p className="text-caption text-ink-muted mt-1 text-right tabular-nums">{(formData.bio || '').length}/300</p>
    </div>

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
        className="btn btn-primary"
      >
        Değişiklikleri kaydet
      </button>
    </div>
  </form>
);

export default ProfileEditForm;
