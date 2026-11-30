import React from 'react';
import { Link } from 'react-router-dom';

// Kullanıcının katıldığı etkinlikler
const ProfileEventsTab = ({ events }) => {
  if (!events || events.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">Bu kullanıcının henüz katıldığı etkinlik bulunmuyor.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {events.map((event) => (
        <Link
          key={event.eventId}
          to={`/events/${event.eventId}`}
          className="border rounded-lg overflow-hidden hover:shadow-md transition-shadow"
        >
          <div className="h-40 bg-gray-200 relative">
            {event.coverImage ? (
              <img src={event.coverImage} alt={event.eventName || event.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-brand-100 text-brand-800">
                <span>{(event.eventName || event.title).charAt(0)}</span>
              </div>
            )}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent text-white p-3">
              <h4 className="font-medium">{event.eventName || event.title}</h4>
              <p className="text-sm opacity-90">{new Date(event.eventDate).toLocaleDateString('tr-TR')}</p>
              {event.isOrganizer && (
                <span className="absolute top-3 right-3 bg-brand-500 text-white text-xs px-2 py-1 rounded-md">
                  Organizatör
                </span>
              )}
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
};

export default ProfileEventsTab;
