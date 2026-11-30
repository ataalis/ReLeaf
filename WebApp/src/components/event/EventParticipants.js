import React from 'react';
import { Link } from 'react-router-dom';
import { FiUsers } from 'react-icons/fi';
import { DEFAULT_USER_IMAGE } from '../../utils/constants';
import { resolveMediaUrl, fallbackImage } from '../../utils/media';
import { Skeleton } from '../ui/Skeleton';

const ParticipantCard = ({ participant }) => {
  const name = participant.name || participant.userName;
  return (
    <Link
      to={`/profile/${participant.userId || participant.id || participant.participantId}`}
      className="flex flex-col items-center p-3 bg-white rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition-all cursor-pointer"
    >
      <div className="w-16 h-16 rounded-full bg-brand-50 overflow-hidden mb-2 border-2 border-brand-100">
        {participant.profileImage ? (
          <img
            src={resolveMediaUrl(participant.profileImage)}
            alt={name || 'Kullanıcı'}
            className="w-full h-full object-cover"
            onError={fallbackImage(DEFAULT_USER_IMAGE)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-brand-100 text-brand-800 text-lg font-bold">
            {(name || '?').charAt(0).toUpperCase()}
          </div>
        )}
      </div>
      <div className="text-center">
        <div className="font-medium text-gray-800 text-sm">{name || 'İsimsiz Kullanıcı'}</div>
        {participant.joinDate && (
          <div className="text-xs text-gray-500 mt-1">
            {new Date(participant.joinDate).toLocaleDateString('tr-TR')} tarihinde katıldı
          </div>
        )}
      </div>
    </Link>
  );
};

const EventParticipants = ({ participants, loading }) => {
  let content;
  if (loading) {
    content = (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4" role="status" aria-label="Katılımcılar yükleniyor">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex flex-col items-center p-3 border border-gray-100 rounded-lg">
            <Skeleton className="w-16 h-16 rounded-full mb-2" />
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    );
  } else if (!participants || participants.length === 0) {
    content = <p className="text-gray-500">Henüz katılımcı bulunmuyor.</p>;
  } else {
    content = (
      <div>
        <div className="mb-4 flex items-center">
          <div className="w-8 h-8 bg-brand-100 text-brand-800 rounded-full flex items-center justify-center mr-2">
            <FiUsers size={18} />
          </div>
          <span className="text-gray-700">
            Toplam <span className="font-semibold">{participants.length}</span> katılımcı
          </span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
          {participants.map((participant, index) => (
            <ParticipantCard key={index} participant={participant} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white shadow-lg rounded-lg overflow-hidden mt-8 p-6">
      <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
        <FiUsers className="mr-2" /> Katılımcılar
      </h2>
      {content}
    </div>
  );
};

export default EventParticipants;
