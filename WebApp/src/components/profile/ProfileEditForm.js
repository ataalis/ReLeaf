import React from 'react';

const inputClass =
  'mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-brand-500 focus:border-brand-500';

const FIELDS = [
  { name: 'name', label: 'Ad', type: 'text' },
  { name: 'surname', label: 'Soyad', type: 'text' },
  { name: 'email', label: 'E-posta', type: 'email' },
];

// Ad, soyad ve e-posta düzenleme formu
const ProfileEditForm = ({ formData, onChange, onSubmit, onCancel }) => (
  <form onSubmit={onSubmit} className="space-y-4">
    {FIELDS.map(({ name, label, type }) => (
      <div key={name}>
        <label htmlFor={name} className="block text-sm font-medium text-gray-700">
          {label}
        </label>
        <input type={type} id={name} name={name} value={formData[name]} onChange={onChange} className={inputClass} required />
      </div>
    ))}

    <div className="flex justify-end space-x-3">
      <button
        type="button"
        onClick={onCancel}
        className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500"
      >
        İptal
      </button>
      <button
        type="submit"
        className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500"
      >
        Kaydet
      </button>
    </div>
  </form>
);

export default ProfileEditForm;
