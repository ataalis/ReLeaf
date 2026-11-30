import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../services/api';
import EventForm from '../components/event/EventForm';
import { Skeleton } from '../components/ui/Skeleton';

const pad = (n) => String(n).padStart(2, '0');

// Backend'den gelen tarihi formdaki tarih ve saat alanlarına ayırır
const splitDate = (value) => {
  const d = new Date(value);
  return {
    eventDate: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    eventTime: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
};

const EditEvent = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const currentUser = api.auth.getCurrentUser();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.event
      .getEventById(id)
      .then((res) => setEvent(res.data))
      .catch(() => setError('Etkinlik yüklenirken bir hata oluştu.'));
  }, [id]);

  const handleSubmit = async (values) => {
    // Backend etkinliği bütün olarak günceller; değişmeyen alanlar mevcut kayıttan gelir
    await api.event.updateEvent(id, {
      eventId: event.eventId,
      createdBy: event.createdBy,
      isCompleted: event.isCompleted,
      ...values,
    });
    toast.success('Etkinlik güncellendi.');
    navigate(`/events/${id}`);
  };

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">{error}</div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="container mx-auto px-4 py-8" role="status" aria-label="Etkinlik yükleniyor">
        <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-md p-6 space-y-4">
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-[300px] w-full" />
        </div>
      </div>
    );
  }

  if (event.createdBy !== currentUser?.userId) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-800 px-4 py-3 rounded">
          Bu etkinliği yalnızca düzenleyen kişi değiştirebilir.
        </div>
        <Link to={`/events/${id}`} className="inline-block mt-4 text-brand-600 hover:text-brand-700">
          Etkinliğe dön
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-md p-6">
        <h1 className="text-2xl font-bold text-brand-600 mb-6">Etkinliği Düzenle</h1>
        <EventForm
          initialValues={{
            title: event.title || '',
            description: event.description || '',
            location: event.location || '',
            eventType: event.eventType || 'diger',
            latitude: Number(event.latitude),
            longitude: Number(event.longitude),
            ...splitDate(event.eventDate),
          }}
          submitLabel="Değişiklikleri Kaydet"
          submittingLabel="Kaydediliyor..."
          onSubmit={handleSubmit}
          onCancel={() => navigate(`/events/${id}`)}
        />
      </div>
    </div>
  );
};

export default EditEvent;
