import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { FiInfo } from 'react-icons/fi';
import api from '../services/api';
import OrganizationForm from '../components/org/OrganizationForm';
import { clearMyOrganizationsCache } from '../utils/organizations';

const CreateOrganization = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleSubmit = async (values) => {
    await api.organization.create(values);
    clearMyOrganizationsCache();
    toast.success(t('orgForm.created'));
    navigate('/organizations');
  };

  return (
    <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-title-lg text-ink">{t('orgForm.createTitle')}</h1>
        <p className="mt-2 text-body text-ink-muted">{t('orgForm.createSubtitle')}</p>
        <div className="alert alert-notice mt-4">
          <FiInfo size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          {t('orgForm.verificationNote')}
        </div>
        <div className="card p-5 sm:p-6 mt-6">
          <OrganizationForm
            submitLabel={t('orgForm.create')}
            submittingLabel={t('createEvent.submitting')}
            noteRequired
            onSubmit={handleSubmit}
            onCancel={() => navigate('/organizations')}
          />
        </div>
      </div>
    </div>
  );
};

export default CreateOrganization;
