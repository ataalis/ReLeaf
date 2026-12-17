import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../services/api';
import EventForm, { toDateInputValue } from '../components/event/EventForm';
import { Skeleton } from '../components/ui/Skeleton';

const pad = (n) => String(n).padStart(2, '0');

// Backend'den gelen tarihi formdaki tarih ve saat alanlarına ayırır
const splitDate = (value) => {
  const d = new Date(value);
  return {
    eventDate: toDateInputValue(d),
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
      <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
        <div className="bg-danger-bg border border-danger/30 text-danger px-4 py-3 rounded">{error}</div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="max-w-content mx-auto px-4 lg:px-6 py-8" role="status" aria-label="Etkinlik yükleniyor">
        <div className="max-w-3xl mx-auto card p-6 space-y-4">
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
      <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
        <div className="alert alert-warning" role="alert">
          Bu etkinliği yalnızca düzenleyen kişi değiştirebilir.
        </div>
        <Link to={`/events/${id}`} className="btn btn-ghost mt-4 -ml-3">
          Etkinliğe dön
        </Link>
      </div>
    );
  }

  if (event.isCompleted) {
    return (
      <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
        <div className="alert alert-warning" role="alert">
          Tamamlanmış bir etkinlik düzenlenemez.
        </div>
        <Link to={`/events/${id}`} className="btn btn-ghost mt-4 -ml-3">
          Etkinliğe dön
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-title-lg text-ink mb-6">Etkinliği düzenle</h1>
        <div className="card p-5 sm:p-6">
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
          submitLabel="Değişiklikleri kaydet"
          submittingLabel="Kaydediliyor…"
          onSubmit={handleSubmit}
          onCancel={() => navigate(`/events/${id}`)}
        />
        </div>
      </div>
    </div>
  );
};

export default EditEvent;
