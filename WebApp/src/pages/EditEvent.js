import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import EventForm, { toDateInputValue } from '../components/event/EventForm';
import { Skeleton } from '../components/ui/Skeleton';
import { getMyOrganizations } from '../utils/organizations';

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
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const currentUser = api.auth.getCurrentUser();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState(null);
  const [myOrgs, setMyOrgs] = useState(null);

  useEffect(() => {
    getMyOrganizations().then(setMyOrgs);
  }, []);

  useEffect(() => {
    api.event
      .getEventById(id)
      .then((res) => setEvent(res.data))
      .catch(() => setError('eventDetails.loadFailed'));
  }, [id]);

  const handleSubmit = async (values) => {
    // Backend etkinliği bütün olarak günceller; değişmeyen alanlar mevcut kayıttan gelir
    await api.event.updateEvent(id, {
      eventId: event.eventId,
      createdBy: event.createdBy,
      isCompleted: event.isCompleted,
      ...values,
    });
    toast.success(t('editEvent.updated'));
    navigate(`/events/${id}`);
  };

  if (error) {
    return (
      <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
        <div className="bg-danger-bg border border-danger/30 text-danger px-4 py-3 rounded">{t(error)}</div>
      </div>
    );
  }

  if (!event || myOrgs === null) {
    return (
      <div className="max-w-content mx-auto px-4 lg:px-6 py-8" role="status" aria-label={t('loading.event')}>
        <div className="max-w-3xl mx-auto card p-6 space-y-4">
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-[300px] w-full" />
        </div>
      </div>
    );
  }

  // Etkinliği düzenleyen kişi ya da etkinliğin kuruluşunun yöneticileri değiştirebilir
  const canEdit =
    event.createdBy === currentUser?.userId ||
    (event.organizationId != null && myOrgs.some((o) => o.organizationId === event.organizationId));

  if (!canEdit) {
    return (
      <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
        <div className="alert alert-warning" role="alert">
          {t('editEvent.onlyOrganizer')}
        </div>
        <Link to={`/events/${id}`} className="btn btn-ghost mt-4 -ml-3">
          {t('editEvent.backToEvent')}
        </Link>
      </div>
    );
  }

  if (event.isCompleted) {
    return (
      <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
        <div className="alert alert-warning" role="alert">
          {t('editEvent.completedLocked')}
        </div>
        <Link to={`/events/${id}`} className="btn btn-ghost mt-4 -ml-3">
          {t('editEvent.backToEvent')}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-title-lg text-ink mb-6">{t('editEvent.title')}</h1>
        <div className="card p-5 sm:p-6">
        <EventForm
          initialValues={{
            title: event.title || '',
            description: event.description || '',
            location: event.location || '',
            eventType: event.eventType || 'diger',
            latitude: Number(event.latitude),
            longitude: Number(event.longitude),
            organizationId: event.organizationId ?? '',
            ...splitDate(event.eventDate),
          }}
          submitLabel={t('editEvent.submit')}
          submittingLabel={t('common.saving')}
          onSubmit={handleSubmit}
          onCancel={() => navigate(`/events/${id}`)}
        />
        </div>
      </div>
    </div>
  );
};

export default EditEvent;
