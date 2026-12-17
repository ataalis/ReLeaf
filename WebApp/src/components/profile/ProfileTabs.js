import React from 'react';
import { FiAward, FiCalendar, FiCamera, FiImage, FiSettings } from 'react-icons/fi';
import { useTranslation } from 'react-i18next';

export const PROFILE_TABS = [
  { key: 'etkinlikler', labelKey: 'profileTabs.etkinlikler', Icon: FiCalendar },
  { key: 'medya', labelKey: 'profileTabs.medya', Icon: FiImage },
  { key: 'rozetler', labelKey: 'profileTabs.rozetler', Icon: FiAward },
  { key: 'gozlemler', labelKey: 'profileTabs.gozlemler', Icon: FiCamera, ownerOnly: true },
  { key: 'ayarlar', labelKey: 'profileTabs.ayarlar', Icon: FiSettings, ownerOnly: true },
];

// ownerOnly sekmeler yalnızca kişinin kendi profilinde görünür
const ProfileTabs = ({ activeTab, onChange, isCurrentUser = false }) => {
  const { t } = useTranslation();
  return (
  <div className="flex border-b border-line overflow-x-auto" role="tablist">
    {PROFILE_TABS.filter((tab) => isCurrentUser || !tab.ownerOnly).map(({ key, labelKey, Icon }) => (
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
        {t(labelKey)}
      </button>
    ))}
  </div>
  );
};

export default ProfileTabs;
