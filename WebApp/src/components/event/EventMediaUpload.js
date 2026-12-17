import React, { useState } from 'react';
import { FiImage } from 'react-icons/fi';
import { toast } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import MediaUpload from '../MediaUpload';
import api from '../../services/api';

// Katılımcı ve organizatörlerin etkinliğe fotoğraf yüklediği bölüm
const EventMediaUpload = ({ eventId, userId, onImageAdded }) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  const handleUploadSuccess = (media) => {
    api.event
      .addMediaToEvent(eventId, media.mediaId)
      .then(() => {
        onImageAdded(media.filePath);
        toast.success(t('media.uploaded'));
        setOpen(false);
      })
      .catch(() => {
        toast.error(t('media.attachFailed'));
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
