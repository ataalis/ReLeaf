import React, { useState } from 'react';
import { FiImage, FiLock } from 'react-icons/fi';
import { toast } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import MediaUpload from '../MediaUpload';
import api from '../../services/api';
import { apiErrorMessage } from '../../utils/apiError';
import { PHASES } from '../../utils/beforeAfter';

const PHASE_HINT = {
  before: 'beforeAfter.phaseHintBefore',
  after: 'beforeAfter.phaseHintAfter',
  general: 'beforeAfter.phaseHintGeneral',
};

// Katılımcı ve organizatörlerin etkinliğe fotoğraf yüklediği bölüm.
// Her fotoğraf "önce", "sonra" ya da "genel" olarak etiketlenir; etkinlik başlamadıysa "sonra" kapalıdır.
const EventMediaUpload = ({ eventId, userId, afterAllowed, onImageAdded }) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState(afterAllowed ? 'after' : 'before');

  const handleUploadSuccess = (media) => {
    api.event
      .addMediaToEvent(eventId, media.mediaId, phase)
      .then(() => {
        onImageAdded({ mediaId: media.mediaId, url: media.filePath, phase, userId });
        toast.success(t('media.uploaded'));
        setOpen(false);
      })
      .catch((err) => {
        toast.error(apiErrorMessage(err, 'media.attachFailed'));
      });
  };

  return (
    <section className="card p-5">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-title-md text-ink flex items-center gap-2">
          <FiImage size={20} className="text-forest-700" aria-hidden="true" /> {t('media.addPhoto')}
        </h2>
        {!open && (
          <button
            onClick={() => setOpen(true)}
            className="btn btn-secondary btn-sm"
          >
            {t('media.uploadPhoto')}
          </button>
        )}
      </div>

      {open && (
        <div className="mb-4">
          <fieldset className="mb-4">
            <legend className="text-label text-ink mb-2">{t('beforeAfter.photoType')}</legend>
            <div className="inline-flex rounded-lg border border-line p-1 gap-1" role="radiogroup">
              {PHASES.map((value) => {
                const locked = value === 'after' && !afterAllowed;
                const selected = phase === value;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={locked}
                    onClick={() => setPhase(value)}
                    title={locked ? t('beforeAfter.afterLocked') : undefined}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-label transition-colors duration-150 ${
                      selected
                        ? 'bg-primary text-white'
                        : locked
                          ? 'text-ink-subtle cursor-not-allowed'
                          : 'text-ink-muted hover:bg-surface-muted'
                    }`}
                  >
                    {locked && <FiLock size={12} aria-hidden="true" />}
                    {t(`beforeAfter.${value}`)}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-caption text-ink-muted">
              {t(PHASE_HINT[phase])}
              {!afterAllowed && <> {t('beforeAfter.afterLocked')}</>}
            </p>
          </fieldset>

          <MediaUpload
            userId={userId}
            onUploadSuccess={handleUploadSuccess}
            onUploadError={() => toast.error(t('media.uploadFailed'))}
          />
          <div className="mt-2">
            <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost btn-sm">
              {t('common.cancel')}
            </button>
          </div>
        </div>
      )}

      <p className="text-body-sm text-ink-muted">
        {t('media.eventHint')}
      </p>
    </section>
  );
};

export default EventMediaUpload;
