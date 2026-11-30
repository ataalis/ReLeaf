import React from 'react';
import { FiAward } from 'react-icons/fi';

// Kullanıcının kazandığı rozetler
const ProfileBadgesTab = ({ badges = [] }) => (
  <div className="py-6">
    <div className="text-center mb-8">
      <div className="w-20 h-20 rounded-full bg-brand-100 flex items-center justify-center mx-auto mb-4">
        <FiAward className="text-brand-600 w-8 h-8" />
      </div>
      <h3 className="text-lg font-semibold text-gray-800">Rozet Vitrini</h3>
      <p className="text-gray-500 mt-2">Kullanıcının kazandığı tüm rozetler</p>
    </div>

    {badges.length > 0 ? (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {badges.map((badge, index) => (
          <div
            key={index}
            className="flex flex-col items-center p-4 bg-white rounded-lg border border-gray-200 hover:shadow-md transition-all"
          >
            <div className="w-16 h-16 rounded-full bg-brand-50 mb-3 flex items-center justify-center">
              <span className="text-2xl">{badge.icon || '🏆'}</span>
            </div>
            <h4 className="font-medium text-gray-800">{badge.name}</h4>
            <p className="text-xs text-gray-500 text-center mt-2">{badge.description}</p>
            {badge.earnedAt && (
              <span className="mt-3 text-xs bg-brand-100 text-brand-800 px-2 py-1 rounded-full">
                {new Date(badge.earnedAt).toLocaleDateString('tr-TR')} tarihinde kazanıldı
              </span>
            )}
          </div>
        ))}
      </div>
    ) : (
      <div className="text-center py-10 bg-gray-50 rounded-lg">
        <p className="text-gray-500 mb-3">Bu kullanıcı henüz rozet kazanmamış</p>
        <p className="text-sm text-gray-400">Etkinliklere katılarak veya düzenleyerek rozet kazanılabilir</p>
      </div>
    )}
  </div>
);

export default ProfileBadgesTab;
