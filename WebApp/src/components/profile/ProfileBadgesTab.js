import React, { useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { formatShortDate } from '../../utils/status';
import { FiAward } from 'react-icons/fi';
import leafBurst from '../../utils/leafBurst';
import Sprout from '../ui/Sprout';

const SEEN_KEY = 'releaf:seenBadges';

const readSeen = (ownerId) => {
  try {
    return JSON.parse(localStorage.getItem(`${SEEN_KEY}:${ownerId}`)) || [];
  } catch {
    return [];
  }
};

const badgeKey = (badge, index) => badge.badgeId ?? badge.id ?? badge.badgeName ?? badge.name ?? index;

// Kullanıcının kazandığı rozetler. Kartlar sırayla dönerek açılır.
// Kendi profilinde daha önce görmediğin rozetler parlar ve yaprak saçar.
const ProfileBadgesTab = ({ badges = [], ownerId, isCurrentUser = false }) => {
  const { t } = useTranslation();
  const gridRef = useRef(null);

  // Yeni rozetler bu açılışta hesaplanır, sonra "görüldü" olarak kaydedilir
  const newKeys = useMemo(() => {
    if (!isCurrentUser || !ownerId) return new Set();
    const seen = new Set(readSeen(ownerId).map(String));
    // İlk ziyarette her şeyi yeni saymayalım; yalnızca kayıt varsa karşılaştır
    if (localStorage.getItem(`${SEEN_KEY}:${ownerId}`) === null) return new Set();
    return new Set(badges.map((b, i) => String(badgeKey(b, i))).filter((k) => !seen.has(k)));
  }, [badges, ownerId, isCurrentUser]);

  useEffect(() => {
    if (!isCurrentUser || !ownerId) return undefined;
    localStorage.setItem(`${SEEN_KEY}:${ownerId}`, JSON.stringify(badges.map((b, i) => String(badgeKey(b, i)))));
    if (newKeys.size === 0) return undefined;
    // Kart açılma animasyonu bitince kutla
    const timer = setTimeout(() => {
      gridRef.current?.querySelectorAll('[data-new-badge="true"]').forEach((el) => leafBurst(el.getBoundingClientRect()));
    }, 700);
    return () => clearTimeout(timer);
  }, [badges, ownerId, isCurrentUser, newKeys]);

  return (
    <div className="py-6">
      <div className="text-center mb-8">
        <div className="w-20 h-20 rounded-full bg-primary-soft flex items-center justify-center mx-auto mb-4">
          <FiAward className="text-primary w-8 h-8" aria-hidden="true" />
        </div>
        <h3 className="text-title-md text-ink">{t('badges.title')}</h3>
        <p className="text-body text-ink-muted mt-2">{t('badges.subtitle')}</p>
      </div>

      {badges.length > 0 ? (
        <div ref={gridRef} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 [perspective:900px]">
          {badges.map((badge, index) => {
            const isNew = newKeys.has(String(badgeKey(badge, index)));
            const name = badge.name || badge.badgeName;
            const description = badge.description || badge.badgeDescription;
            return (
              <div
                key={badgeKey(badge, index)}
                data-new-badge={isNew}
                className={`badge-card card relative flex flex-col items-center p-4 overflow-hidden ${isNew ? 'badge-card-new' : ''}`}
                style={{ animationDelay: `${Math.min(index, 8) * 90}ms` }}
              >
                {isNew && (
                  <span className="badge absolute top-2 right-2 bg-warning-bg text-warning">{t('badges.new')}</span>
                )}
                <div className="badge-medal w-16 h-16 rounded-full bg-forest-50 text-forest-700 mb-3 flex items-center justify-center">
                  <FiAward size={28} aria-hidden="true" />
                </div>
                <h4 className="text-title-sm text-ink text-center">{name}</h4>
                {description && <p className="text-body-sm text-ink-muted text-center mt-2">{description}</p>}
                {badge.earnedAt && (
                  <span className="badge mt-3 bg-success-bg text-success">
                    {t('badges.earnedOn', { date: formatShortDate(badge.earnedAt) })}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-10 bg-forest-50 rounded-2xl">
          <Sprout className="w-20 h-20 mx-auto mb-2" />
          <p className="text-body text-ink mb-2">{t('badges.empty')}</p>
          <p className="text-body-sm text-ink-muted">{t('badges.howTo')}</p>
        </div>
      )}
    </div>
  );
};

export default ProfileBadgesTab;
