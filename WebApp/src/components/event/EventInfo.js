import React from 'react';
import { Link } from 'react-router-dom';
import { getEventType } from '../../utils/constants';

const InfoRow = ({ iconPath, label, children }) => (
  <p className="text-gray-600 mb-2 flex items-center">
    <svg className="w-5 h-5 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      {iconPath}
    </svg>
    <span className="font-medium">{label}:</span>
    {children}
  </p>
);

// Başlık, etiketler, tarih/konum/organizatör ve katıl/tamamla butonları
const EventInfo = ({
  event,
  currentUser,
  isParticipant,
  isOrganizer,
  joining,
  completing,
  onJoin,
  onLeave,
  onComplete,
}) => {
  const eventType = getEventType(event.eventType);
  const eventDate = new Date(event.eventDate);
  const formattedDate = eventDate.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  const formattedTime = eventDate.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-2">{event.eventName || event.title}</h1>
      <div className="flex items-center space-x-4 mb-4">
        <span className={`inline-block px-3 py-1 text-sm rounded-full ${eventType.tagClass}`}>{eventType.label}</span>
        {event.maxParticipants && (
          <span className="inline-block px-3 py-1 bg-gray-100 text-gray-800 text-sm rounded-full">
            Maks. {event.maxParticipants} Kişi
          </span>
        )}
      </div>
      <div className="flex items-center space-x-4 mb-4">
        <span className="bg-brand-100 text-brand-800 text-sm font-medium px-2.5 py-0.5 rounded">100 Puan</span>
        {event.isCompleted ? (
          <span className="bg-blue-100 text-blue-800 text-sm font-medium px-2.5 py-0.5 rounded">Tamamlandı</span>
        ) : (
          <span className="bg-yellow-100 text-yellow-800 text-sm font-medium px-2.5 py-0.5 rounded">Devam Ediyor</span>
        )}
      </div>
      <p className="text-gray-600 mb-4">{event.description}</p>

      <div className="mb-4">
        <InfoRow
          label="Tarih"
          iconPath={<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />}
        >
          &nbsp;{formattedDate}, {formattedTime}
        </InfoRow>

        <InfoRow
          label="Konum"
          iconPath={
            <>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </>
          }
        >
          &nbsp;{event.locationAddress || event.location || 'Belirtilmemiş'}
        </InfoRow>

        <InfoRow
          label="Organizatör"
          iconPath={<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />}
        >
          {event.creator ? (
            <Link to={`/profile/${event.creator.userId}`} className="text-brand-600 hover:text-brand-700 ml-1">
              {event.creator.name} {event.creator.surname}
            </Link>
          ) : (
            <span className="ml-1">Belirtilmemiş</span>
          )}
        </InfoRow>
      </div>

      <div className="mt-6">
        {currentUser && (
          <button
            onClick={isParticipant ? onLeave : onJoin}
            disabled={joining}
            className={`w-full ${
              isParticipant ? 'bg-red-500 hover:bg-red-600' : 'bg-brand-600 hover:bg-brand-700'
            } text-white px-4 py-2 rounded-lg transition-colors ${joining ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {joining ? 'İşlem yapılıyor...' : isParticipant ? 'Etkinlikten Ayrıl' : 'Etkinliğe Katıl'}
          </button>
        )}

        {isOrganizer && !event.isCompleted && (
          <button
            onClick={onComplete}
            disabled={completing}
            className={`w-full mt-2 bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-lg transition-colors ${
              completing ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            {completing ? 'Tamamlanıyor...' : 'Etkinliği Tamamla ve Puanları Dağıt'}
          </button>
        )}
      </div>
    </div>
  );
};

export default EventInfo;
