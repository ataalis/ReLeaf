import React from 'react';
import { useTranslation } from 'react-i18next';

// Platform tarafından doğrulanmış resmi kuruluş işareti
const VerifiedBadge = ({ size = 16, withLabel = false, className = '' }) => {
  const { t } = useTranslation();
  const label = t('org.verified');
  return (
    <span className={`inline-flex items-center gap-1 text-info ${className}`} title={label}>
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
        <path
          fill="currentColor"
          d="M12 1.5l2.6 2 3.3-.2.9 3.2 2.7 1.9-1.2 3.1 1.2 3.1-2.7 1.9-.9 3.2-3.3-.2-2.6 2-2.6-2-3.3.2-.9-3.2-2.7-1.9 1.2-3.1-1.2-3.1 2.7-1.9.9-3.2 3.3.2z"
        />
        <path fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" d="M8 12.3l2.7 2.7L16.2 9.4" />
      </svg>
      {withLabel ? <span className="text-label">{label}</span> : <span className="sr-only">{label}</span>}
    </span>
  );
};

export default VerifiedBadge;
