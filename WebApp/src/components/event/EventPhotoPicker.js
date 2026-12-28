import React, { useEffect, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import { toast } from 'react-hot-toast';
import { FiUpload, FiX } from 'react-icons/fi';
import { useTranslation } from 'react-i18next';

export const MAX_EVENT_PHOTOS = 5;

// Etkinlik oluştururken seçilen fotoğraflar; yükleme etkinlik oluşturulduktan sonra yapılır
const EventPhotoPicker = ({ photos, onChange }) => {
  const { t } = useTranslation();
  const remaining = MAX_EVENT_PHOTOS - photos.length;

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    // Backend'in kabul ettiği türler ve boyut sınırı (5MB). 'image/*' WebP ve HEIC'i de geçirirdi.
    accept: { 'image/jpeg': ['.jpeg', '.jpg'], 'image/png': ['.png'], 'image/gif': ['.gif'] },
    maxSize: 5 * 1024 * 1024,
    multiple: true,
    disabled: remaining <= 0,
    onDrop: (acceptedFiles, fileRejections) => {
      if (fileRejections.length > 0) {
        toast.error(t('media.someRejected'));
      }
      if (acceptedFiles.length > remaining) {
        toast.error(t('media.maxPhotos', { count: MAX_EVENT_PHOTOS }));
      }
      const added = acceptedFiles
        .slice(0, Math.max(remaining, 0))
        .map((file) => ({ file, preview: URL.createObjectURL(file) }));
      if (added.length > 0) onChange([...photos, ...added]);
    },
  });

  // Sayfadan çıkılınca önizleme adreslerini serbest bırak
  const photosRef = useRef(photos);
  photosRef.current = photos;
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.preview)), []);

  const removePhoto = (index) => {
    URL.revokeObjectURL(photos[index].preview);
    onChange(photos.filter((_, i) => i !== index));
  };

  return (
    <div>
      <span className="field-label">
        {t('media.photos')} <span className="text-ink-muted font-normal">{t('media.optionalMax', { count: MAX_EVENT_PHOTOS })}</span>
      </span>

      {photos.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 mb-3">
          {photos.map((photo, index) => (
            <div key={photo.preview} className="pop-in relative aspect-square rounded-lg overflow-hidden border border-line">
              <img src={photo.preview} alt={t('media.selectedPhoto', { n: index + 1 })} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => removePhoto(index)}
                aria-label={t('media.removePhoto')}
                className="absolute top-1 right-1 w-7 h-7 rounded-full bg-surface-inverse/60 text-white flex items-center justify-center hover:bg-surface-inverse/80"
              >
                <FiX size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {remaining > 0 && (
        <div
          {...getRootProps()}
          className={`dropzone group border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-[colors,transform] duration-200 ${
            isDragActive ? 'dropzone-active border-forest-700 bg-forest-50' : 'border-line hover:border-forest-700'
          }`}
        >
          <input {...getInputProps()} />
          <FiUpload className="dz-icon mx-auto h-8 w-8 text-forest-700" aria-hidden="true" />
          <p className="mt-2 text-label text-ink">
            {isDragActive ? t('media.dropHere') : t('media.clickOrDrag')}
          </p>
          <p className="mt-1 text-caption text-ink-muted">{t('media.formatsEach')}</p>
        </div>
      )}
    </div>
  );
};

export default EventPhotoPicker;
