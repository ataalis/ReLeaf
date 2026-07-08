import React, { useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { FiUpload, FiCheck, FiX } from 'react-icons/fi';
import api from '../services/api';

const MediaUpload = ({ userId, eventId, onUploadSuccess, onUploadError, setAsProfileImage = false }) => {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [filePreview, setFilePreview] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif']
    },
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
        onUploadError && onUploadError(new Error('Dosya 5MB\'dan küçük olmalıdır.'));
      } else {
        onUploadError && onUploadError(new Error('Geçersiz dosya türü. Lütfen resim yükleyin.'));
      }
    }
  });

  const handleUpload = async (file) => {
    if (!file) return;
    
    setUploading(true);
    setProgress(0);
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      // Simüle edilmiş ilerleme
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          const newProgress = prev + Math.random() * 10;
          return newProgress >= 90 ? 90 : newProgress;
        });
      }, 200);
      
      let response;
      if (userId) {
        // Daha detaylı hata ayıklama ekleyelim
        console.log('Dosya yükleme başlıyor:', file.name, file.type, file.size);
        
        try {
          // Dosya yükleme işlemi - daha güvenli şekilde yükleme yapalım
          response = await api.media.uploadMedia(userId, formData, setAsProfileImage);
          console.log('Yükleme yanıtı:', response);
          console.log('Backend yanıtı detayları:', {
            status: response.status,
            data: response.data,
            filePath: response.data?.filePath,
            mediaId: response.data?.mediaId
          });
          
          // Eğer medya başarıyla yüklendi ve eventId varsa, etkinliğe medyayı ekle
          if (response.data && eventId) {
            console.log('Etkinliğe medya ekleniyor:', eventId, response.data.mediaId);
            await api.event.addMediaToEvent(eventId, response.data.mediaId);
          }
        } catch (uploadError) {
          console.error('Yükleme hatası:', uploadError);
          throw uploadError;
        }
      } else {
        // userId zorunlu olduğundan, bu durumu kontrol etmek gerekir
        throw new Error('Kullanıcı kimliği gereklidir');
      }
      
      clearInterval(progressInterval);
      setProgress(100);
      
      setTimeout(() => {
        setUploading(false);
        setProgress(0);
        setFilePreview(null);
        setSelectedFile(null);
        
        if (onUploadSuccess) {
          // API'nin döndürdüğü filePath kullanıldığından emin ol
          // Sunucu URL'si ile dosya yolunu birleştir
          const baseUrl = 'http://localhost:5000';
          const imageUrl = response.data?.filePath?.startsWith('http') 
            ? response.data.filePath 
            : `${baseUrl}${response.data.filePath}`;
          
          console.log('Tam resim URL:', imageUrl);
          console.log('Mediaİd:', response.data?.mediaId);
          
          // Orijinal response.data'yı geçiyor, ancak filePath'i güncelliyoruz
          onUploadSuccess({
            ...response.data,
            mediaId: response.data?.mediaId,
            filePath: imageUrl
          });
        }
      }, 500);
      
    } catch (error) {
      // Hata durumunda daha detaylı bilgi
      console.error('Medya yükleme hatası:', error);
      console.error('Hata detayları:', error.response ? error.response.data : 'Yanıt yok');
      
      setUploading(false);
      setProgress(0);
      
      if (onUploadError) {
        const errorMessage = error.response && error.response.data
          ? error.response.data.message || 'Yükleme başarısız oldu'
          : 'Sunucu bağlantı hatası, lütfen internet bağlantınızı kontrol edin';
        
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
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors
            ${isDragActive ? 'border-green-500 bg-green-50' : 'border-gray-300 hover:border-green-500'}`}
        >
          <input {...getInputProps()} />
          <FiUpload className="mx-auto h-12 w-12 text-gray-400" />
          <p className="mt-2 text-sm font-medium text-gray-900">
            {isDragActive ? 'Dosyayı buraya bırakın' : 'Fotoğraf yüklemek için tıklayın veya sürükleyin'}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            PNG, JPG, GIF (maksimum 5MB)
          </p>
        </div>
      ) : (
        <div className="rounded-lg overflow-hidden">
          {filePreview && (
            <div className="relative">
              <img 
                src={filePreview} 
                alt="Önizleme" 
                className="w-full h-48 object-cover rounded-lg"
              />
              {uploading ? (
                <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                  <div className="text-center text-white">
                    <div className="w-full bg-gray-200 rounded-full h-2.5 mb-2">
                      <div 
                        className="bg-green-500 h-2.5 rounded-full transition-all" 
                        style={{ width: `${progress}%` }}
                      ></div>
                    </div>
                    <p className="text-sm font-medium">Yükleniyor... {Math.round(progress)}%</p>
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex justify-between">
                  <button
                    onClick={resetUpload}
                    className="flex items-center text-red-600 px-3 py-1 rounded hover:bg-red-50"
                    type="button"
                  >
                    <FiX className="mr-1" />
                    <span>İptal</span>
                  </button>
                  <button
                    onClick={() => handleUpload(selectedFile)}
                    className="flex items-center bg-green-600 text-white px-4 py-1 rounded hover:bg-green-700"
                    type="button"
                  >
                    <FiCheck className="mr-1" />
                    <span>Kaydet</span>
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