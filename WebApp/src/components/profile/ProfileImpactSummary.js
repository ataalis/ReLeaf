import React from 'react';
import { FiAward, FiCamera, FiCalendar, FiFlag } from 'react-icons/fi';
import { useTranslation } from 'react-i18next';

// Profil başındaki etki özeti: gözlem, katılım, düzenleme ve rozet sayıları.
// Gözlem sayısı yalnızca kişinin kendi profilinde bilinir (observations null ise gizlenir).
const ProfileImpactSummary = ({ observations, joined, organized, badges }) => {
  const { t } = useTranslation();
  const tiles = [
    observations !== null && { label: t('impact.observations'), value: observations, Icon: FiCamera },
    { label: t('impact.joined'), value: joined, Icon: FiCalendar },
    { label: t('impact.organized'), value: organized, Icon: FiFlag },
    { label: t('impact.badges'), value: badges, Icon: FiAward },
  ].filter(Boolean);

  return (
    <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
      {tiles.map(({ label, value, Icon }) => (
        <div key={label} className="rounded-xl bg-forest-50 p-3">
          <Icon size={16} className="text-forest-700" aria-hidden="true" />
          <p className="text-title-md text-ink tabular-nums mt-1">{value}</p>
          <p className="text-caption text-ink-muted">{label}</p>
        </div>
      ))}
    </div>
  );
};

export default ProfileImpactSummary;
