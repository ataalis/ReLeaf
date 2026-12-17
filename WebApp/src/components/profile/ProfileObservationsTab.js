import React from 'react';
import { FiMapPin } from 'react-icons/fi';
import { DEFAULT_EVENT_IMAGE } from '../../utils/constants';
import { resolveMediaUrl, fallbackImage } from '../../utils/media';
import Sprout from '../ui/Sprout';
import { useTranslation } from 'react-i18next';
import { formatLongDate } from '../../utils/status';

// Sunucudaki analiz durumunun seçili dildeki karşılığı. Analiz sonucu kesin tanım değildir.
export const OBSERVATION_STATUS = {
  Pending: { labelKey: 'observations.pending', className: 'bg-warning-bg text-warning' },
  Completed: { labelKey: 'observations.completed', className: 'bg-success-bg text-success' },
  Failed: { labelKey: 'observations.failed', className: 'bg-surface-muted text-ink-muted' },
};

// Kullanıcının mobil uygulamadan gönderdiği kirlilik gözlemleri
const ProfileObservationsTab = ({ observations }) => {
  const { t } = useTranslation();
  if (!observations || observations.length === 0) {
    return (
      <div className="text-center py-8">
        <Sprout className="w-20 h-20 mx-auto mb-2" />
        <p className="text-body text-ink-muted">{t('observations.empty')}</p>
        <p className="text-body-sm text-ink-muted mt-1">{t('observations.howTo')}</p>
      </div>
    );
  }

  const sorted = [...observations].sort((a, b) => new Date(b.capturedAt) - new Date(a.capturedAt));

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      {sorted.map((item) => {
        const known = OBSERVATION_STATUS[item.analysisStatus];
        const status = known
          ? { label: t(known.labelKey), className: known.className }
          : { label: item.analysisStatus, className: 'bg-surface-muted text-ink-muted' };
        return (
          <div key={item.observationId} className="card overflow-hidden">
            <img
              src={resolveMediaUrl(item.filePath)}
              alt={t('observations.alt')}
              className="w-full h-32 object-cover bg-forest-50"
              onError={fallbackImage(DEFAULT_EVENT_IMAGE)}
            />
            <div className="p-3 space-y-1.5">
              <span className={`badge ${status.className}`}>{status.label}</span>
              <p className="text-caption text-ink-muted">
                {formatLongDate(item.capturedAt)}
              </p>
              <p className="flex items-center gap-1 text-caption text-ink-muted tabular-nums">
                <FiMapPin size={12} aria-hidden="true" />
                {Number(item.latitude).toFixed(4)}, {Number(item.longitude).toFixed(4)}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ProfileObservationsTab;
