import React, { useState } from 'react';
import { FiPlus, FiTrash2 } from 'react-icons/fi';
import { toast } from 'react-hot-toast';
import MediaUpload from '../MediaUpload';
import { mediaService } from '../../services/api';
import { DEFAULT_EVENT_IMAGE } from '../../utils/constants';
import { resolveMediaUrl, fallbackImage } from '../../utils/media';
import Sprout from '../ui/Sprout';
import { useTranslation } from 'react-i18next';
import { formatShortDate } from '../../utils/status';

// Kullanıcının paylaştığı fotoğraflar
const ProfileMediaTab = ({ userId, media, setMedia, isCurrentUser }) => {
  const { t } = useTranslation();
  const [showUpload, setShowUpload] = useState(false);

  const handleUploadSuccess = (item) => {
    setMedia((prev) => [...prev, item]);
    setShowUpload(false);
    toast.success(t('upload.done'));
  };

  const handleDelete = async (mediaId) => {
    try {
      await mediaService.deleteMedia(mediaId);
      setMedia((prev) => prev.filter((m) => m.mediaId !== mediaId));
    } catch {
      toast.error(t('media.deleteFailed'));
    }
  };

  return (
    <div>
      {isCurrentUser && (
        <div className="mb-4">
          {showUpload ? (
            <div>
              <MediaUpload
                userId={userId}
                onUploadSuccess={handleUploadSuccess}
                onUploadError={(err) => toast.error(err?.message || t('media.uploadFailed'))}
              />
              <button
                type="button"
                onClick={() => setShowUpload(false)}
                className="btn btn-ghost btn-sm mt-2"
              >
                {t('common.cancel')}
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowUpload(true)}
              className="flex items-center justify-center gap-2 w-full p-4 border-2 border-dashed border-line rounded-xl text-label text-primary hover:border-forest-700 hover:bg-forest-50 transition-colors"
            >
              <FiPlus size={20} aria-hidden="true" />
              {t('media.addPhoto')}
            </button>
          )}
        </div>
      )}

      {!media || media.length === 0 ? (
        <div className="text-center py-8">
          <Sprout className="w-20 h-20 mx-auto mb-2" />
          <p className="text-body text-ink-muted">{t('media.noneShared')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {media.map((item) => (
            <div key={item.mediaId} className="card overflow-hidden relative">
              <img
                src={resolveMediaUrl(item.filePath)}
                alt={item.description || t('media.userPost')}
                className="w-full h-40 object-cover"
                onError={fallbackImage(DEFAULT_EVENT_IMAGE)}
              />
              {item.description && (
                <div className="p-3">
                  <p className="text-body-sm text-ink">{item.description}</p>
                  {item.createdAt && (
                    <p className="text-caption text-ink-muted mt-1">{formatShortDate(item.createdAt)}</p>
                  )}
                </div>
              )}

              {isCurrentUser && (
                <button
                  onClick={() => handleDelete(item.mediaId)}
                  className="absolute top-2 right-2 w-9 h-9 flex items-center justify-center bg-surface text-danger rounded-full shadow-raised hover:bg-danger-bg transition-colors"
                  aria-label={t('media.delete')}
                >
                  <FiTrash2 size={18} aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProfileMediaTab;
