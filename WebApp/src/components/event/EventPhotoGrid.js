import React, { useState } from 'react';
import { FiImage, FiStar } from 'react-icons/fi';
import { useTranslation } from 'react-i18next';
import { DEFAULT_EVENT_IMAGE } from '../../utils/constants';
import { fallbackImage } from '../../utils/media';
import { PHASES } from '../../utils/beforeAfter';

const TABS = ['all', 'before', 'after'];

const PHASE_BADGE = {
  before: 'bg-surface-inverse/70 text-white',
  after: 'bg-primary text-white',
};

// Etkinlik galerisi: Tümü / Önce / Sonra sekmeleri. Tıklanan fotoğraf tam ekran açılır.
// Organizatör her fotoğrafın türünü değiştirebilir ve karşılaştırmada gösterilecek fotoğrafı seçebilir.
const EventPhotoGrid = ({ photos, onOpen, canManage = false, afterAllowed = true, showcase = {}, onChangePhase, onSetShowcase }) => {
  const { t } = useTranslation();
  const [tab, setTab] = useState('all');
  if (photos.length === 0) return null;

  const counts = {
    all: photos.length,
    before: photos.filter((p) => p.phase === 'before').length,
    after: photos.filter((p) => p.phase === 'after').length,
  };
  const visible = tab === 'all' ? photos : photos.filter((p) => p.phase === tab);
  const showTabs = counts.before > 0 || counts.after > 0;

  return (
    <section className="card p-5">
      <h2 className="text-title-md text-ink mb-4 flex items-center gap-2">
        <FiImage size={20} className="text-forest-700" aria-hidden="true" /> {t('media.gallery')}
      </h2>

      {showTabs && (
        <div className="mb-4 flex gap-1 border-b border-line" role="tablist" aria-label={t('beforeAfter.photoType')}>
          {TABS.map((key) => {
            const selected = tab === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setTab(key)}
                className={`relative -mb-px px-3 py-2 text-label transition-colors duration-150 ${
                  selected ? 'text-primary' : 'text-ink-muted hover:text-primary'
                }`}
              >
                {t(`beforeAfter.${key}`)}
                <span
                  className={`ml-2 rounded-full px-2 py-0.5 text-caption tabular-nums ${
                    selected ? 'bg-primary-soft text-primary' : 'bg-surface-muted text-ink-muted'
                  }`}
                >
                  {counts[key]}
                </span>
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-primary transition-transform duration-200 ${
                    selected ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </button>
            );
          })}
        </div>
      )}

      {visible.length === 0 ? (
        <p className="text-body-sm text-ink-muted">{t('beforeAfter.noPhotosInTab')}</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {visible.map((photo, index) => {
            const inShowcase =
              (photo.phase === 'before' && showcase.before?.mediaId === photo.mediaId) ||
              (photo.phase === 'after' && showcase.after?.mediaId === photo.mediaId);
            return (
              <div key={photo.mediaId ?? index} className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpen(visible, index)}
                  aria-label={t('media.enlargePhoto', { n: index + 1 })}
                  className="relative rounded-lg overflow-hidden h-40 bg-forest-50"
                >
                  <img
                    src={photo.url}
                    alt=""
                    className="w-full h-full object-cover"
                    onError={fallbackImage(DEFAULT_EVENT_IMAGE)}
                  />
                  {PHASE_BADGE[photo.phase] && (
                    <span className={`badge absolute left-2 top-2 ${PHASE_BADGE[photo.phase]}`}>
                      {t(`beforeAfter.${photo.phase}`)}
                    </span>
                  )}
                  {inShowcase && (
                    <span className="badge absolute right-2 top-2 bg-white text-forest-700" title={t('beforeAfter.inShowcase')}>
                      <FiStar size={12} aria-hidden="true" /> {t('beforeAfter.showcase')}
                    </span>
                  )}
                </button>

                {canManage && photo.mediaId != null && (
                  <div className="flex items-center gap-1.5">
                    <select
                      value={photo.phase}
                      onChange={(e) => onChangePhase(photo, e.target.value)}
                      aria-label={t('beforeAfter.changePhase', { n: index + 1 })}
                      className="input h-8 py-0 px-2 text-caption flex-1 min-w-0"
                    >
                      {PHASES.map((phase) => (
                        <option key={phase} value={phase} disabled={phase === 'after' && !afterAllowed && photo.phase !== 'after'}>
                          {t(`beforeAfter.${phase}`)}
                        </option>
                      ))}
                    </select>
                    {(photo.phase === 'before' || photo.phase === 'after') && (
                      <button
                        type="button"
                        onClick={() => onSetShowcase(photo)}
                        disabled={inShowcase}
                        aria-pressed={inShowcase}
                        title={inShowcase ? t('beforeAfter.inShowcase') : t('beforeAfter.setShowcase')}
                        aria-label={inShowcase ? t('beforeAfter.inShowcase') : t('beforeAfter.setShowcase')}
                        className={`btn btn-ghost btn-sm h-8 w-8 p-0 justify-center ${inShowcase ? 'text-warning-accent' : 'text-ink-muted'}`}
                      >
                        <FiStar size={16} aria-hidden="true" fill={inShowcase ? 'currentColor' : 'none'} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default EventPhotoGrid;
