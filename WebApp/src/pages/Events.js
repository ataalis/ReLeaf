import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FiSearch, FiX } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/api';
import EventCard from '../components/ui/EventCard';
import Reveal from '../components/ui/Reveal';
import Sprout from '../components/ui/Sprout';
import { EventCardGridSkeleton } from '../components/ui/Skeleton';
import { EVENT_TYPES, getEventType } from '../utils/constants';
import { getEventStatus } from '../utils/status';
import { getParticipantCount, getPastEvents, getUpcomingEvents } from '../utils/events';

const TABS = [
  { value: '', label: 'Yaklaşan' },
  { value: 'gecmis', label: 'Tamamlanan ve geçmiş' },
];

// Türkçe karakterleri sadeleştirip küçük harfe çevirir: "Kıyı" ile "kiyi" eşleşsin
const normalize = (text = '') =>
  text
    .toLocaleLowerCase('tr-TR')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ı/g, 'i');

// /etkinlikler: bütün etkinlikler. Sekme, tür ve arama adres çubuğunda tutulur
// (?durum=gecmis&tur=temizlik&q=...), böylece filtrelenmiş liste paylaşılabilir.
const Events = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('durum') === 'gecmis' ? 'gecmis' : '';
  const type = searchParams.get('tur') || '';
  const query = searchParams.get('q') || '';

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState(query);

  useEffect(() => {
    let active = true;
    api.event
      .getAllEvents()
      .then((res) => {
        if (active) setEvents(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) setError('Etkinlikler yüklenirken bir hata oluştu. Lütfen daha sonra tekrar deneyin.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  // Arama kutusu yazarken adres çubuğunu her harfte değil, kısa bir duraksamadan sonra günceller
  useEffect(() => {
    if (search === query) return undefined;
    const timer = setTimeout(() => updateParam('q', search.trim()), 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const upcoming = useMemo(() => getUpcomingEvents(events), [events]);
  const past = useMemo(() => getPastEvents(events), [events]);

  const list = useMemo(() => {
    const source = tab === 'gecmis' ? past : upcoming;
    const q = normalize(query);
    return source.filter((event) => {
      if (type && getEventType(event.eventType).value !== type) return false;
      if (!q) return true;
      const haystack = normalize(
        [event.eventName, event.title, event.locationAddress, event.location].filter(Boolean).join(' ')
      );
      return haystack.includes(q);
    });
  }, [tab, type, query, upcoming, past]);

  const filtersActive = Boolean(type || query);

  const clearFilters = () => {
    setSearch('');
    const next = new URLSearchParams(searchParams);
    next.delete('tur');
    next.delete('q');
    setSearchParams(next, { replace: true });
  };

  const handleCreate = () => {
    if (!api.auth.isAuthenticated()) {
      navigate('/register');
      return;
    }
    navigate('/#etkinlik-haritasi');
    toast('Etkinliğin yapılacağı yeri haritada seçin.');
  };

  const chipClass = (selected) =>
    `h-10 shrink-0 rounded-full border px-4 text-label transition-colors duration-150 ${
      selected
        ? 'border-primary bg-primary text-white'
        : 'border-line-strong bg-surface text-ink hover:bg-forest-50 hover:text-primary'
    }`;

  return (
    <div className="max-w-content mx-auto px-4 lg:px-6 py-8">
      <header className="mb-6 max-w-2xl">
        <h1 className="text-title-lg text-ink">Etkinlikler</h1>
        <p className="mt-2 text-body text-ink-muted">
          Ağaç dikme, park ve kıyı temizliği gibi gönüllü etkinliklerine göz at, sana uygun olana katıl.
        </p>
      </header>

      {/* Sekmeler */}
      <div className="mb-4 flex gap-1 border-b border-line" role="tablist" aria-label="Etkinlik durumu">
        {TABS.map((t) => {
          const selected = tab === t.value;
          const count = t.value === 'gecmis' ? past.length : upcoming.length;
          return (
            <button
              key={t.value || 'yaklasan'}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => updateParam('durum', t.value)}
              className={`relative -mb-px px-4 py-3 text-label transition-colors duration-150 ${
                selected ? 'text-primary' : 'text-ink-muted hover:text-primary'
              }`}
            >
              {t.label}
              {!loading && (
                <span
                  className={`ml-2 rounded-full px-2 py-0.5 text-caption tabular-nums ${
                    selected ? 'bg-primary-soft text-primary' : 'bg-surface-muted text-ink-muted'
                  }`}
                >
                  {count}
                </span>
              )}
              <span
                aria-hidden="true"
                className={`absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-primary transition-transform duration-200 ${
                  selected ? 'scale-x-100' : 'scale-x-0'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Arama ve tür filtresi */}
      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative block lg:w-80 shrink-0">
          <span className="sr-only">Etkinlik ara</span>
          <FiSearch size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="İsim veya konum ara"
            className="input pl-10"
          />
        </label>
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Türe göre filtrele">
          <button type="button" onClick={() => updateParam('tur', '')} aria-pressed={!type} className={chipClass(!type)}>
            Tümü
          </button>
          {EVENT_TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => updateParam('tur', type === t.value ? '' : t.value)}
              aria-pressed={type === t.value}
              className={chipClass(type === t.value)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <EventCardGridSkeleton count={6} />
      ) : error ? (
        <div className="alert alert-danger">{error}</div>
      ) : list.length === 0 ? (
        <div className="card p-8 flex flex-col items-center text-center gap-3">
          <Sprout className="w-20 h-20" />
          <p className="text-body text-ink">
            {filtersActive
              ? 'Bu filtrelere uyan etkinlik yok.'
              : tab === 'gecmis'
                ? 'Henüz tamamlanmış etkinlik yok.'
                : 'Yakında etkinlik yok. İlk etkinliği sen oluştur.'}
          </p>
          {filtersActive ? (
            <button type="button" onClick={clearFilters} className="btn btn-secondary btn-sm">
              <FiX size={16} aria-hidden="true" />
              Filtreleri temizle
            </button>
          ) : tab !== 'gecmis' ? (
            <button type="button" onClick={handleCreate} className="btn btn-secondary btn-sm">
              Etkinlik oluştur
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.map((event, i) => (
            <Reveal key={event.eventId} delay={Math.min(i, 5) * 60} className="flex [&>*]:w-full">
              <EventCard
                event={event}
                participantCount={getParticipantCount(event)}
                status={tab === 'gecmis' ? getEventStatus(event) : null}
              />
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
};

export default Events;
