import React from 'react';
import { FiAward, FiCalendar, FiImage } from 'react-icons/fi';

export const PROFILE_TABS = [
  { key: 'etkinlikler', label: 'Etkinlikler', Icon: FiCalendar },
  { key: 'medya', label: 'Medya', Icon: FiImage },
  { key: 'rozetler', label: 'Rozetler', Icon: FiAward },
];

const ProfileTabs = ({ activeTab, onChange }) => (
  <div className="flex border-b">
    {PROFILE_TABS.map(({ key, label, Icon }) => (
      <button
        key={key}
        onClick={() => onChange(key)}
        className={`px-4 py-3 font-medium text-sm flex items-center ${
          activeTab === key ? 'text-brand-600 border-b-2 border-brand-500' : 'text-gray-500 hover:text-gray-700'
        }`}
      >
        <Icon className="mr-2" />
        {label}
      </button>
    ))}
  </div>
);

export default ProfileTabs;
