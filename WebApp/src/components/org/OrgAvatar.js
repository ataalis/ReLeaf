import React from 'react';

// Kuruluş logosu yerine baş harfler; renk türe göre (belediye, STK, şirket, diğer)
const TONES = {
  municipality: 'bg-info-bg text-info',
  ngo: 'bg-success-bg text-success',
  company: 'bg-event-coast-bg text-event-coast',
  other: 'bg-surface-muted text-ink',
};

const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toLocaleUpperCase())
    .join('') || '?';

const OrgAvatar = ({ org, size = 'w-12 h-12 text-title-sm' }) => (
  <div
    className={`${size} ${TONES[org?.type] || TONES.other} rounded-2xl flex items-center justify-center font-bold shrink-0`}
    aria-hidden="true"
  >
    {initials(org?.name)}
  </div>
);

export default OrgAvatar;
