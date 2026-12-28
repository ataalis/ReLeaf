import React, { useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { FiUpload, FiCheck, FiX } from 'react-icons/fi';
import api from '../services/api';
import { resolveMediaUrl } from '../utils/media';
import ProgressRing from './ui/ProgressRing';
import { useTranslation } from 'react-i18next';
import { apiErrorMessage } from '../utils/apiError';

const MediaUpload = ({ userId, eventId, onUploadSuccess, onUploadError, setAsProfileImage = false }) => {
  const { t } = useTranslation();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [filePreview, setFilePreview] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'image/jpeg': ['.jpeg', '.jpg'], 'image/png': ['.png'], 'image/gif': ['.gif'] },
    maxSize: 5242880, // 5MB
    maxFiles: 1,
    onDrop: acceptedFiles => {
      if (acceptedFiles.length > 0) {
        const file = acceptedFiles[0];
        setFilePreview(URL.createObjectURL(file));
        setSelectedFile(file);
        // handleUpload(file); // Artık otomatik yükleme yapmıyoruz
      }
    },
    onDropRejected: fileRejections => {
      const rejection = fileRejections[0];
      if (rejection.errors[0].code === 'file-too-large') {
        onUploadError && onUploadError(new Error(t('upload.tooLarge')));
      } else {
        onUploadError && onUploadError(new Error(t('upload.invalidType')));
      }
    }
  });

  const handleUpload = async (file) => {
    if (!file) return;
    
    setUploading(true);
    setProgress(0);
    let progressInterval;

    try {
      const formData = new FormData();
      formData.append('file', file);

      // Simüle edilmiş ilerleme
      progressInterval = setInterval(() => {
        setProgress(prev => {
          const newProgress = prev + Math.random() * 10;
          return newProgress >= 90 ? 90 : newProgress;
        });
      }, 200);
      
      let response;
      if (userId) {
        response = await api.media.uploadMedia(userId, formData, setAsProfileImage);

        // Medya yüklendiyse ve eventId verildiyse, medyayı etkinliğe de ekle
        if (response.data && eventId) {
          await api.event.addMediaToEvent(eventId, response.data.mediaId);
        }
      } else {
        // userId zorunlu olduğundan, bu durumu kontrol etmek gerekir
        throw new Error(t('upload.userRequired'));
      }
      
      clearInterval(progressInterval);
      setProgress(100);
      
      setTimeout(() => {
        setUploading(false);
        setProgress(0);
        setFilePreview(null);
        setSelectedFile(null);
        
        if (onUploadSuccess) {
          onUploadSuccess({
            ...response.data,
            mediaId: response.data?.mediaId,
            filePath: resolveMediaUrl(response.data?.filePath),
          });
        }
      }, 500);
    } catch (error) {
      clearInterval(progressInterval);
      setUploading(false);
      setProgress(0);
      
      if (onUploadError) {
        const errorMessage = error.response
          ? apiErrorMessage(error, 'upload.failed')
          : t('upload.network');
        
        onUploadError(new Error(errorMessage));
      }
    }
  };
  
  const resetUpload = () => {
    setFilePreview(null);
    setSelectedFile(null);
  };
  
  return (
    <div className="w-full">
      {!filePreview && !uploading ? (
        <div 
          {...getRootProps()} 
          className={`dropzone group border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-[colors,transform] duration-200
            ${isDragActive ? 'dropzone-active border-forest-700 bg-forest-50' : 'border-line hover:border-forest-700'}`}
        >
          <input {...getInputProps()} />
          <FiUpload className="dz-icon mx-auto h-10 w-10 text-forest-700" aria-hidden="true" />
          <p className="mt-2 text-label text-ink">
            {isDragActive ? t('upload.dropFile') : t('upload.clickOrDrag')}
          </p>
          <p className="mt-1 text-caption text-ink-muted">
            {t('upload.formats')}
          </p>
        </div>
      ) : (
        <div className="rounded-lg overflow-hidden">
          {filePreview && (
            <div className="relative">
              <img 
                src={filePreview} 
                alt={t('upload.preview')}
                className="pop-in w-full h-48 object-cover rounded-lg"
              />
              {uploading ? (
                <div className="absolute inset-0 overflow-hidden rounded-lg bg-surface-inverse/55 flex items-center justify-center">
                  {/* Fotoğrafın üzerinden geçen tarama çizgisi */}
                  {progress < 100 && <div className="scan-line" aria-hidden="true" />}
                  <div className="relative text-center text-white">
                    <ProgressRing value={progress} className="text-forest-300">
                      {progress >= 100 ? (
                        <FiCheck size={28} className="check-pop text-white" aria-hidden="true" />
                      ) : (
                        <span className="text-label tabular-nums text-white">%{Math.round(progress)}</span>
                      )}
                    </ProgressRing>
                    <p className="mt-2 text-label">{progress >= 100 ? t('upload.done') : t('upload.uploading')}</p>
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex justify-between">
                  <button
                    onClick={resetUpload}
                    className="btn btn-danger-ghost btn-sm"
                    type="button"
                  >
                    <FiX size={16} aria-hidden="true" />
                    <span>{t('common.cancel')}</span>
                  </button>
                  <button
                    onClick={() => handleUpload(selectedFile)}
                    className="btn btn-primary btn-sm"
                    type="button"
                  >
                    <FiCheck size={16} aria-hidden="true" />
                    <span>{t('common.save')}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MediaUpload; 