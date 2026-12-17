import React from 'react';
import { FiTrash2, FiDroplet, FiFeather, FiBookOpen, FiCalendar } from 'react-icons/fi';
import { getEventType } from '../../utils/constants';

// Etkinlik türünün Feather ikonu (kart kapağı yoksa ve etiketlerde kullanılır)
const TYPE_ICONS = {
  temizlik: FiTrash2,
  kiyi: FiDroplet,
  agaclandirma: FiFeather,
  egitim: FiBookOpen,
  diger: FiCalendar,
};

export const getEventTypeIcon = (value) => TYPE_ICONS[getEventType(value).value] || FiCalendar;

// event-type-tag
const EventTypeTag = ({ type, className = '' }) => {
  const eventType = getEventType(type);
  return <span className={`badge ${eventType.tagClass} ${className}`}>{eventType.label}</span>;
};

export default EventTypeTag;
