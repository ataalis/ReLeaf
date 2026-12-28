import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import EventForm from '../components/event/EventForm';
import EventPhotoPicker from '../components/event/EventPhotoPicker';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { apiErrorMessage } from '../utils/apiError';

const CreateEvent = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  // Ana sayfadaki haritadan gelindiyse konum hazır gelir; yoksa formdaki haritadan seçilir
  const presetLocation = location.state?.location;

  const [photos, setPhotos] = useState([]);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  const handleSubmit = async (values) => {
    const response = await api.event.createEvent({
      ...values,
      isCompleted: false,
      mediaList: [],
      participants: [],
    });
    const eventId = response.data?.eventId;

    // Seçilen fotoğrafları oluşan etkinliğe yükle. Etkinlik zaten oluştuğu için
    // yükleme hatası formu hata durumuna düşürmez (tekrar gönderilip etkinlik çoğalmasın).
    if (eventId && photos.length > 0) {
      const results = await Promise.allSettled(
        photos.map((photo) => api.event.uploadEventMedia(eventId, photo.file))
      );
      const failed = results.filter((r) => r.status === 'rejected');
      if (failed.length > 0) {
        toast.error(apiErrorMessage(failed[0].reason, 'media.uploadFailed'));
        toast.error(t('createEvent.photosFailed', { count: failed.length }));
      }
    }

    toast.success(t('createEvent.created'));
    navigate(eventId ? `/events/${eventId}` : '/');
  };

  return (
    <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
      <div className="max-w-3xl mx-auto">
        <div className="mb-6 flex items-start gap-4">
          <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-primary-soft text-primary flex items-center justify-center">
            <LeafShape className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-title-lg text-ink">{t('dashboard.createNew')}</h1>
            <p className="text-body text-ink-muted mt-1">
              {t('createEvent.subtitle')}
            </p>
          </div>
        </div>
        <div className="card p-5 sm:p-6">
          <EventForm
            initialValues={{
              latitude: presetLocation?.latitude ?? null,
              longitude: presetLocation?.longitude ?? null,
              location: presetLocation?.address || '',
              // Kuruluş sayfasındaki "Etkinlik oluştur" ile gelindiyse kuruluş seçili gelir
              organizationId: location.state?.organizationId ?? '',
            }}
            submitLabel={t('createEvent.submit')}
            submittingLabel={t('createEvent.submitting')}
            onSubmit={handleSubmit}
            onCancel={() => setConfirmCancelOpen(true)}
          >
            <EventPhotoPicker photos={photos} onChange={setPhotos} />
          </EventForm>
        </div>
      </div>
      <ConfirmDialog
        open={confirmCancelOpen}
        title={t('createEvent.cancelTitle')}
        message={t('createEvent.cancelMessage')}
        confirmLabel={t('common.yes')}
        cancelLabel={t('common.no')}
        danger
        onConfirm={() => navigate('/', { replace: true })}
        onCancel={() => setConfirmCancelOpen(false)}
      />
    </div>
  );
};

// Dekoratif yaprak şekli (ek paket gerektirmemek için satır içi SVG)
const LeafShape = ({ className }) => (
  <svg
    className={`pointer-events-none ${className}`}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8z" />
  </svg>
);

export default CreateEvent;
