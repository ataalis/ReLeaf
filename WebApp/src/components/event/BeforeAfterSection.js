import React from 'react';
import { FiImage } from 'react-icons/fi';
import { useTranslation } from 'react-i18next';
import BeforeAfterSlider from './BeforeAfterSlider';
import { DEFAULT_EVENT_IMAGE } from '../../utils/constants';
import { fallbackImage } from '../../utils/media';

const Placeholder = ({ label }) => (
  <div className="flex h-full min-h-[160px] items-center justify-center rounded-lg border-2 border-dashed border-line bg-surface-muted p-4 text-center text-body-sm text-ink-muted">
    <span className="flex flex-col items-center gap-2">
      <FiImage size={22} aria-hidden="true" />
      {label}
    </span>
  </div>
);

const SinglePhoto = ({ url, label }) => (
  <figure className="relative h-[200px] sm:h-[260px] overflow-hidden rounded-lg bg-forest-50">
    <img src={url} alt={label} className="w-full h-full object-cover" onError={fallbackImage(DEFAULT_EVENT_IMAGE)} />
    <figcaption className="badge absolute left-3 top-3 bg-surface-inverse/70 text-white">{label}</figcaption>
  </figure>
);

// Etkinlik detayında "Önce / Sonra" bölümü. İki taraf da varsa sürgülü karşılaştırma,
// biri eksikse mevcut fotoğraf ve eksik taraf için yer tutucu gösterilir.
const BeforeAfterSection = ({ pair, canUpload }) => {
  const { t } = useTranslation();
  const { before, after } = pair;

  if (!before && !after) {
    if (!canUpload) return null;
    return (
      <section className="card p-5">
        <h2 className="text-title-md text-ink mb-2">{t('beforeAfter.title')}</h2>
        <p className="text-body-sm text-ink-muted">{t('beforeAfter.emptyOrganizer')}</p>
      </section>
    );
  }

  return (
    <section className="card p-5">
      <div className="mb-4">
        <h2 className="text-title-md text-ink">{t('beforeAfter.title')}</h2>
        <p className="text-body-sm text-ink-muted">{t('beforeAfter.subtitle')}</p>
      </div>

      {before && after ? (
        <>
          <BeforeAfterSlider beforeUrl={before.url} afterUrl={after.url} />
          <p className="mt-2 text-caption text-ink-subtle text-center">{t('beforeAfter.dragHint')}</p>
        </>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {before ? <SinglePhoto url={before.url} label={t('beforeAfter.before')} /> : <Placeholder label={t('beforeAfter.waitingBefore')} />}
          {after ? <SinglePhoto url={after.url} label={t('beforeAfter.after')} /> : <Placeholder label={t('beforeAfter.waitingAfter')} />}
        </div>
      )}
    </section>
  );
};

export default BeforeAfterSection;
