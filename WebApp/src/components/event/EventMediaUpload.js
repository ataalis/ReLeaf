import React, { useState } from 'react';
import { FiImage } from 'react-icons/fi';
import { toast } from 'react-hot-toast';
import MediaUpload from '../MediaUpload';
import api from '../../services/api';

// Katılımcı ve organizatörlerin etkinliğe fotoğraf yüklediği bölüm
const EventMediaUpload = ({ eventId, userId, onImageAdded }) => {
  const [open, setOpen] = useState(false);

  const handleUploadSuccess = (media) => {
    api.event
      .addMediaToEvent(eventId, media.mediaId)
      .then(() => {
        onImageAdded(media.filePath);
        toast.success('Fotoğraf başarıyla yüklendi');
        setOpen(false);
      })
      .catch(() => {
        toast.error('Fotoğraf yüklendi ancak etkinliğe eklenirken hata oluştu');
      });
  };

  return (
    <div className="mt-6 p-4 border rounded-lg">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-medium text-gray-800 flex items-center">
          <FiImage className="mr-2" /> Medya Yükle
        </h3>
        {!open && (
          <button
            onClick={() => setOpen(true)}
            className="px-4 py-2 bg-brand-600 text-white rounded-md hover:bg-brand-700 text-sm"
          >
            Fotoğraf Yükle
          </button>
        )}
      </div>

      {open && (
        <div className="mb-4">
          <MediaUpload
            userId={userId}
            onUploadSuccess={handleUploadSuccess}
            onUploadError={() => toast.error('Fotoğraf yüklenirken bir hata oluştu')}
          />
          <div className="mt-2">
            <button type="button" onClick={() => setOpen(false)} className="text-sm text-gray-500 hover:text-gray-700">
              İptal
            </button>
          </div>
        </div>
      )}

      <p className="text-sm text-gray-500">
        Etkinlik ile ilgili fotoğrafları buradan yükleyebilirsiniz. Yüklenen fotoğraflar etkinlik galerisinde
        görüntülenecektir.
      </p>
    </div>
  );
};

export default EventMediaUpload;
