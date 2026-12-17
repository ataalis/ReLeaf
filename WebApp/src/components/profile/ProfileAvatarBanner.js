import React, { useRef } from 'react';
import { FiCamera } from 'react-icons/fi';
import { useTranslation } from 'react-i18next';
import { DEFAULT_USER_IMAGE } from '../../utils/constants';
import { resolveMediaUrl, fallbackImage } from '../../utils/media';

const avatarClass =
  'w-28 h-28 sm:w-32 sm:h-32 rounded-full absolute bottom-0 left-6 sm:left-10 transform translate-y-1/2 border-4 border-white';

// Profilin üstündeki koyu orman şeridi ve profil fotoğrafı.
// Kendi profilinde avatarın köşesindeki düğmeyle fotoğraf değiştirilir.
const ProfileAvatarBanner = ({ user, canEdit = false, uploading = false, onPhotoSelected }) => {
  const { t } = useTranslation();
  const inputRef = useRef(null);

  const handleChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file && onPhotoSelected) onPhotoSelected(file);
  };

  return (
    <div className="relative h-40 sm:h-48 bg-gradient-to-b from-forest-900 to-forest-700">
      {user.profileImage ? (
        <img
          src={resolveMediaUrl(user.profileImage)}
          alt={`${user.name} ${user.surname}`}
          className={`${avatarClass} object-cover ${uploading ? 'opacity-60' : ''}`}
          onError={fallbackImage(DEFAULT_USER_IMAGE)}
        />
      ) : (
        <div className={`${avatarClass} bg-primary-soft flex items-center justify-center`}>
          <span className="text-primary text-title-lg">
            {user.name.charAt(0)}
            {user.surname.charAt(0)}
          </span>
        </div>
      )}

      {canEdit && (
        <>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="absolute bottom-0 left-[6.5rem] sm:left-[8.5rem] translate-y-[150%] z-10 w-9 h-9 rounded-full bg-surface text-primary border border-line shadow flex items-center justify-center hover:bg-forest-50 disabled:opacity-60"
            aria-label={t('profile.changePhoto')}
            title={t('profile.changePhoto')}
          >
            <FiCamera size={16} aria-hidden="true" />
          </button>
          <input
            ref={inputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.gif,image/jpeg,image/png,image/gif"
            className="hidden"
            onChange={handleChange}
          />
        </>
      )}
    </div>
  );
};

export default ProfileAvatarBanner;
