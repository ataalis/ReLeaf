import React from 'react';
import { useTranslation } from 'react-i18next';

// E-postayla gelen 6 haneli kod. "123 456" gibi yapıştırılsa da yalnızca rakamlar alınır.
const CodeInput = ({ id, value, onChange }) => {
  const { t } = useTranslation();
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {t('verifyEmail.code')}
      </label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        title={t('verifyEmail.codeHint')}
        required
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
        className="input"
      />
    </div>
  );
};

export default CodeInput;
