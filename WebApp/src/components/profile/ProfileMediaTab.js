import React, { useState } from 'react';
import { FiPlus } from 'react-icons/fi';
import { toast } from 'react-hot-toast';
import MediaUpload from '../MediaUpload';
import { mediaService } from '../../services/api';
import { DEFAULT_EVENT_IMAGE } from '../../utils/constants';
import { resolveMediaUrl, fallbackImage } from '../../utils/media';

// Kullanıcının paylaştığı fotoğraflar
const ProfileMediaTab = ({ userId, media, setMedia, isCurrentUser }) => {
  const [showUpload, setShowUpload] = useState(false);

  const handleUploadSuccess = (item) => {
    setMedia((prev) => [...prev, item]);
    setShowUpload(false);
    toast.success('Fotoğraf yüklendi');
  };

  const handleDelete = async (mediaId) => {
    try {
      await mediaService.deleteMedia(mediaId);
      setMedia((prev) => prev.filter((m) => m.mediaId !== mediaId));
    } catch {
      toast.error('Medya silinirken bir hata oluştu.');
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
                onUploadError={(err) => toast.error(err?.message || 'Fotoğraf yüklenirken bir hata oluştu.')}
              />
              <button
                type="button"
                onClick={() => setShowUpload(false)}
                className="mt-2 text-sm text-gray-500 hover:text-gray-700"
              >
                İptal
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowUpload(true)}
              className="flex items-center justify-center w-full p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 transition-colors"
            >
              <FiPlus className="mr-2" />
              Yeni Medya Ekle
            </button>
          )}
        </div>
      )}

      {!media || media.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-500">Bu kullanıcının henüz paylaşımı bulunmuyor.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {media.map((item) => (
            <div key={item.mediaId} className="rounded-lg overflow-hidden shadow-sm border border-gray-200 relative">
              <img
                src={resolveMediaUrl(item.filePath)}
                alt={item.description || 'Kullanıcı paylaşımı'}
                className="w-full h-40 object-cover"
                onError={fallbackImage(DEFAULT_EVENT_IMAGE)}
              />
              {item.description && (
                <div className="p-2">
                  <p className="text-sm text-gray-700">{item.description}</p>
                  {item.createdAt && (
                    <p className="text-xs text-gray-500 mt-1">{new Date(item.createdAt).toLocaleDateString('tr-TR')}</p>
                  )}
                </div>
              )}

              {isCurrentUser && (
                <button
                  onClick={() => handleDelete(item.mediaId)}
                  className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full hover:bg-red-600 transition-colors"
                  aria-label="Medyayı sil"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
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
