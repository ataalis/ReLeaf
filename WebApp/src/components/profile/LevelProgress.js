import React, { useEffect, useState } from 'react';
import { FiTrendingUp } from 'react-icons/fi';
import { Trans, useTranslation } from 'react-i18next';
import i18n from '../../i18n';
import useCountUp from '../../hooks/useCountUp';

// Puana göre gönüllü seviyesi. Backend'de seviye/rozet eşiği tanımlı olmadığı için
// eşikler şimdilik burada; her etkinlik 100 puan getirir.
// Seviye adı seçili dilde okunur (locales/*/level.json > names)
const level = (key, min) => ({
  key,
  min,
  get name() {
    return i18n.t(`level.names.${key}`);
  },
});

export const LEVELS = [
  level('seed', 0),
  level('sprout', 100),
  level('sapling', 300),
  level('tree', 600),
  level('forest', 1000),
  level('guardian', 2000),
];

export const getLevel = (points) => {
  let index = 0;
  LEVELS.forEach((level, i) => {
    if (points >= level.min) index = i;
  });
  const current = LEVELS[index];
  const next = LEVELS[index + 1] || null;
  const ratio = next ? (points - current.min) / (next.min - current.min) : 1;
  return { current, next, ratio: Math.max(0, Math.min(1, ratio)) };
};

// Puan ve bir sonraki seviyeye kalan yol; çubuk ilk çizimde 0'dan dolar
const LevelProgress = ({ points = 0 }) => {
  const { t } = useTranslation();
  const { current, next, ratio } = getLevel(points);
  const shownPoints = useCountUp(points);
  const [fill, setFill] = useState(0);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setFill(ratio));
    return () => cancelAnimationFrame(frame);
  }, [ratio]);

  return (
    <div className="mt-3 max-w-sm">
      <div className="flex items-baseline justify-between gap-2">
        <span className="flex items-center gap-1.5 text-label text-primary">
          <FiTrendingUp size={14} aria-hidden="true" />
          {current.name}
        </span>
        <span className="text-caption text-ink-muted tabular-nums">
          {t('eventInfo.pointsValue', { count: shownPoints })}
        </span>
      </div>
      <div
        className="mt-1.5 h-2.5 rounded-full bg-surface-muted overflow-hidden"
        role="progressbar"
        aria-label={t('level.progress')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(ratio * 100)}
      >
        <div
          className="level-fill h-full rounded-full bg-gradient-to-r from-forest-500 to-forest-700"
          style={{ width: `${fill * 100}%` }}
        />
      </div>
      <p className="mt-1 text-caption text-ink-muted">
        {next ? (
          <Trans
            i18nKey="level.next"
            count={next.min - points}
            values={{ name: next.name }}
            components={{ strong: <strong className="text-ink" /> }}
          />
        ) : (
          t('level.max')
        )}
      </p>
    </div>
  );
};

export default LevelProgress;
