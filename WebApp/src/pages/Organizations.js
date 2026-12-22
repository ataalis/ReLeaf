import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiPlus, FiSearch } from 'react-icons/fi';
import api from '../services/api';
import OrgCard from '../components/org/OrgCard';
import PendingOrganizations from '../components/org/PendingOrganizations';
import Reveal from '../components/ui/Reveal';
import Sprout from '../components/ui/Sprout';
import { Skeleton } from '../components/ui/Skeleton';
import { ORG_TYPES } from '../utils/organizations';

// /organizations: belediyeler, STK'lar ve şirketler. Tür ve arama adres çubuğunda tutulur (?tur=ngo&q=...)
const Organizations = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const type = searchParams.get('tur') || '';
  const query = searchParams.get('q') || '';
  const [search, setSearch] = useState(query);
  const [orgs, setOrgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  // Bir kuruluş onaylanınca dizin yeniden yüklenir
  const [approvedCount, setApprovedCount] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.organization
      .list({ type: type || undefined, q: query || undefined })
      .then((res) => active && setOrgs(Array.isArray(res.data) ? res.data : []))
      .then(() => active && setError(false))
      .catch(() => active && setError(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [type, query, approvedCount]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    if (search === query) return undefined;
    const timer = setTimeout(() => updateParam('q', search.trim()), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const chipClass = (selected) =>
    `h-10 shrink-0 rounded-full border px-4 text-label transition-colors duration-150 ${
      selected
        ? 'border-primary bg-primary text-white'
        : 'border-line-strong bg-surface text-ink hover:bg-forest-50 hover:text-primary'
    }`;

  const createTarget = api.auth.isAuthenticated() ? '/organizations/new' : '/register';

  return (
    <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-title-lg text-ink">{t('orgs.title')}</h1>
          <p className="mt-2 text-body text-ink-muted">{t('orgs.subtitle')}</p>
        </div>
        <Link to={createTarget} className="btn btn-primary shrink-0">
          <FiPlus size={18} aria-hidden="true" />
          {t('orgs.create')}
        </Link>
      </header>

      {api.auth.isAuthenticated() && <PendingOrganizations onApproved={() => setApprovedCount((n) => n + 1)} />}

      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative block lg:w-80 shrink-0">
          <span className="sr-only">{t('orgs.search')}</span>
          <FiSearch size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('orgs.searchPlaceholder')}
            className="input pl-10"
          />
        </label>
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={t('orgs.filterByType')}>
          <button type="button" onClick={() => updateParam('tur', '')} aria-pressed={!type} className={chipClass(!type)}>
            {t('common.all')}
          </button>
          {ORG_TYPES.map((ot) => (
            <button
              key={ot.value}
              type="button"
              onClick={() => updateParam('tur', type === ot.value ? '' : ot.value)}
              aria-pressed={type === ot.value}
              className={chipClass(type === ot.value)}
            >
              {ot.plural}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" role="status" aria-label={t('orgs.loading')}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card p-4 flex gap-4">
              <Skeleton className="w-12 h-12 rounded-2xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="alert alert-danger">{t('orgs.loadFailed')}</div>
      ) : orgs.length === 0 ? (
        <div className="card p-8 flex flex-col items-center text-center gap-3">
          <Sprout className="w-20 h-20" />
          <p className="text-body text-ink">{type || query ? t('orgs.emptyFiltered') : t('orgs.empty')}</p>
          <Link to={createTarget} className="btn btn-secondary btn-sm">
            <FiPlus size={16} aria-hidden="true" />
            {t('orgs.create')}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {orgs.map((org, i) => (
            <Reveal key={org.organizationId} delay={Math.min(i, 5) * 60} className="flex [&>*]:w-full">
              <OrgCard org={org} />
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
};

export default Organizations;
