import React from 'react';
import { FiMapPin } from 'react-icons/fi';
import { DEFAULT_EVENT_IMAGE } from '../../utils/constants';
import { resolveMediaUrl, fallbackImage } from '../../utils/media';
import Sprout from '../ui/Sprout';

// Sunucudaki analiz durumunun Türkçe karşılığı. Analiz sonucu kesin tanım değildir.
export const OBSERVATION_STATUS = {
  Pending: { label: 'Analiz bekleniyor', className: 'bg-warning-bg text-warning' },
  Completed: { label: 'Analiz tamamlandı', className: 'bg-success-bg text-success' },
  Failed: { label: 'Analiz yapılamadı', className: 'bg-surface-muted text-ink-muted' },
};

// Kullanıcının mobil uygulamadan gönderdiği kirlilik gözlemleri
const ProfileObservationsTab = ({ observations }) => {
  if (!observations || observations.length === 0) {
    return (
      <div className="text-center py-8">
        <Sprout className="w-20 h-20 mx-auto mb-2" />
        <p className="text-body text-ink-muted">Henüz gözlem göndermedin.</p>
        <p className="text-body-sm text-ink-muted mt-1">Mobil uygulamadan kirlilik fotoğrafı çekerek haritaya katkı verebilirsin.</p>
      </div>
    );
  }

  const sorted = [...observations].sort((a, b) => new Date(b.capturedAt) - new Date(a.capturedAt));

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      {sorted.map((item) => {
        const status = OBSERVATION_STATUS[item.analysisStatus] || { label: item.analysisStatus, className: 'bg-surface-muted text-ink-muted' };
        return (
          <div key={item.observationId} className="card overflow-hidden">
            <img
              src={resolveMediaUrl(item.filePath)}
              alt="Kirlilik gözlemi"
              className="w-full h-32 object-cover bg-forest-50"
              onError={fallbackImage(DEFAULT_EVENT_IMAGE)}
            />
            <div className="p-3 space-y-1.5">
              <span className={`badge ${status.className}`}>{status.label}</span>
              <p className="text-caption text-ink-muted">
                {new Date(item.capturedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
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
