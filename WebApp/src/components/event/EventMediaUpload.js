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
    <section className="card p-5">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-title-md text-ink flex items-center gap-2">
          <FiImage size={20} className="text-forest-700" aria-hidden="true" /> Fotoğraf ekle
        </h2>
        {!open && (
          <button
            onClick={() => setOpen(true)}
            className="btn btn-secondary btn-sm"
          >
            Fotoğraf yükle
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
            <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost btn-sm">
              Vazgeç
            </button>
          </div>
        </div>
      )}

      <p className="text-body-sm text-ink-muted">
        Etkinlik ile ilgili fotoğrafları buradan yükleyebilirsiniz. Yüklenen fotoğraflar etkinlik galerisinde
        görüntülenecektir.
      </p>
    </section>
  );
};

export default EventMediaUpload;
