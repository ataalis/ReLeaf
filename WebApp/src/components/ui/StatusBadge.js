import React from 'react';
import { STATUS_TONES } from '../../utils/status';

// status-badge: kapsül, badge tipografisi, durum renginin metin + zemin ikilisi.
// status: utils/status.js içindeki yardımcılardan dönen { label, tone } nesnesi.
const StatusBadge = ({ status, icon: Icon, className = '' }) => {
  if (!status) return null;
  return (
    <span className={`badge ${STATUS_TONES[status.tone] || STATUS_TONES.neutral} ${className}`}>
      {Icon && <Icon size={12} aria-hidden="true" />}
      {status.label}
    </span>
  );
};

export default StatusBadge;
