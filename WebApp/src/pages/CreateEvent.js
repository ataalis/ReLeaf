import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../services/api';
import EventForm from '../components/event/EventForm';

const CreateEvent = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Ana sayfadaki haritadan gelindiyse konum hazır gelir; yoksa formdaki haritadan seçilir
  const presetLocation = location.state?.location;

  const handleSubmit = async (values) => {
    const response = await api.event.createEvent({
      ...values,
      isCompleted: false,
      mediaList: [],
      participants: [],
    });
    toast.success('Etkinlik başarıyla oluşturuldu!');
    navigate(response.data?.eventId ? `/events/${response.data.eventId}` : '/');
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-3xl mx-auto bg-white rounded-lg shadow-md p-6">
        <h1 className="text-2xl font-bold text-brand-600 mb-6">Yeni Etkinlik Oluştur</h1>
        <EventForm
          initialValues={{
            latitude: presetLocation?.latitude ?? null,
            longitude: presetLocation?.longitude ?? null,
            location: presetLocation?.address || '',
          }}
          submitLabel="Etkinlik Oluştur"
          submittingLabel="Oluşturuluyor..."
          onSubmit={handleSubmit}
          onCancel={() => navigate(-1)}
        />
      </div>
    </div>
  );
};

export default CreateEvent;
