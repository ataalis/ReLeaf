import React from 'react';
import { DEFAULT_USER_IMAGE } from '../../utils/constants';
import { resolveMediaUrl, fallbackImage } from '../../utils/media';

const avatarClass =
  'w-32 h-32 rounded-full absolute bottom-0 left-10 transform translate-y-1/2 border-4 border-white shadow-md';

// Profilin üstündeki yeşil şerit ve profil fotoğrafı
const ProfileAvatarBanner = ({ user }) => (
  <div className="relative h-48 bg-brand-100">
    {user.profileImage ? (
      <img
        src={resolveMediaUrl(user.profileImage)}
        alt={`${user.name} ${user.surname}`}
        className={`${avatarClass} object-cover`}
        onError={fallbackImage(DEFAULT_USER_IMAGE)}
      />
    ) : (
      <div className={`${avatarClass} bg-brand-500 flex items-center justify-center`}>
        <span className="text-white text-2xl font-bold">
          {user.name.charAt(0)}
          {user.surname.charAt(0)}
        </span>
      </div>
    )}
  </div>
);

export default ProfileAvatarBanner;
