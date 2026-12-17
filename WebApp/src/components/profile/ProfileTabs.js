import React from 'react';
import { FiAward, FiCalendar, FiCamera, FiImage, FiSettings } from 'react-icons/fi';

export const PROFILE_TABS = [
  { key: 'etkinlikler', label: 'Etkinlikler', Icon: FiCalendar },
  { key: 'medya', label: 'Medya', Icon: FiImage },
  { key: 'rozetler', label: 'Rozetler', Icon: FiAward },
  { key: 'gozlemler', label: 'Gözlemlerim', Icon: FiCamera, ownerOnly: true },
  { key: 'ayarlar', label: 'Hesap ayarları', Icon: FiSettings, ownerOnly: true },
];

// ownerOnly sekmeler yalnızca kişinin kendi profilinde görünür
const ProfileTabs = ({ activeTab, onChange, isCurrentUser = false }) => (
  <div className="flex border-b border-line overflow-x-auto" role="tablist">
    {PROFILE_TABS.filter((tab) => isCurrentUser || !tab.ownerOnly).map(({ key, label, Icon }) => (
      <button
        key={key}
        onClick={() => onChange(key)}
        role="tab"
        aria-selected={activeTab === key}
        className={`-mb-px px-4 h-12 text-label flex items-center gap-2 border-b-2 transition-colors ${
          activeTab === key ? 'text-primary border-primary' : 'text-ink-muted border-transparent hover:text-ink'
        }`}
      >
        <Icon size={18} aria-hidden="true" />
        {label}
      </button>
    ))}
  </div>
);

export default ProfileTabs;
