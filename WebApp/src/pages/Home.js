import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { FiMapPin, FiUsers, FiCheckCircle, FiPlus, FiArrowRight, FiBriefcase } from 'react-icons/fi';
import api from '../services/api';
import Map from '../components/Map';
import { EventCardGridSkeleton } from '../components/ui/Skeleton';
import EventCard from '../components/ui/EventCard';
import CreateEventCard from '../components/ui/CreateEventCard';
import { getUpcomingEvents } from '../utils/events';
import PostCard from '../components/blog/PostCard';
import { getLatestPosts } from '../content/blog/posts';
import { MAP_DEFAULT_CENTER } from '../utils/constants';
import Illustration from '../components/illustrations/Illustration';
import Reveal from '../components/ui/Reveal';
import useCountUp from '../hooks/useCountUp';
import useHeroMotion from '../hooks/useHeroMotion';
import Sprout from '../components/ui/Sprout';
import { SideScenery, HeroCurve } from '../components/illustrations/Scenery';

const UPCOMING_PREVIEW_COUNT = 3;

const getParticipantCount = (event) => event.participantCount || event.participants?.length || 0;

// Kapak istatistiği: veri gelince sayı 0'dan hedefe sayar
const StatCard = ({ icon: Icon, value, loading, label }) => {
  const shown = useCountUp(value, { enabled: !loading });
  return (
    <div className="flex items-center gap-3 rounded-2xl px-4 py-3 bg-forest-900/60 backdrop-blur-sm ring-1 ring-white/15">
      <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-forest-300">
        <Icon size={20} aria-hidden="true" />
      </div>
      <div>
        <div className="text-metric tabular-nums">{loading ? '–' : shown}</div>
        <div className="text-body-sm text-forest-200">{label}</div>
      </div>
    </div>
  );
};

const Hero = ({ stats, loading, onExplore, onCreate }) => {
  const { t } = useTranslation();
  const sceneRef = useRef(null);
  useHeroMotion(sceneRef);

  return (
  <section ref={sceneRef} className="hero-scene relative overflow-hidden bg-gradient-to-b from-forest-900 to-forest-700 xl:bg-none xl:bg-forest-900 text-white">
    {/* Figma AI ile üretilen kapak sahnesi; dar ekranlarda metnin altında kalmasın diye gizli */}
    {/* Çok geniş ekranlarda sahne büyüyüp üstten kırpılmasın diye genişliği sınırlı;
        soldaki boşluk zaten sahnenin gökyüzü rengiyle (forest-900) aynı */}
    <div className="hidden xl:block absolute inset-y-0 right-0 w-full max-w-[1500px]">
      <Illustration name="heroA" align="xMaxYMax" />
    </div>

    <div className="relative max-w-content mx-auto px-4 lg:px-6 py-14 md:py-20">
      <div className="max-w-2xl">
        <h1 className="text-[34px] md:text-[44px] font-bold leading-[1.1] tracking-[-0.02em] text-white">
          {t('home.hero.title')}
        </h1>
        <p className="mt-4 text-[17px] leading-relaxed text-forest-100 max-w-xl">
          {t('home.hero.subtitle')}
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onExplore}
            className="btn bg-white text-primary hover:bg-forest-50"
          >
            {t('home.hero.join')}
          </button>
          <button
            type="button"
            onClick={onCreate}
            className="btn text-white ring-1 ring-inset ring-white/40 hover:bg-white/10"
          >
            <FiPlus size={20} aria-hidden="true" />
            {t('common.createEvent')}
          </button>
        </div>
      </div>

      <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-3xl xl:max-w-lg">
        <StatCard icon={FiMapPin} value={stats.activeEvents} loading={loading} label={t('home.stats.active')} />
        <StatCard icon={FiUsers} value={stats.volunteers} loading={loading} label={t('home.stats.volunteers')} />
        <StatCard icon={FiCheckCircle} value={stats.completedEvents} loading={loading} label={t('home.stats.completed')} />
      </div>
    </div>
    <HeroCurve className="absolute bottom-0 left-0 w-full h-6 md:h-10 text-canvas pointer-events-none" />
  </section>
  );
};

const Home = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const mapSectionRef = useRef(null);
  const latestPosts = getLatestPosts(3);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mapMarkers, setMapMarkers] = useState([]);

  // Etkinlikleri yükle ve harita işaretçilerini oluştur
  useEffect(() => {
    let isMounted = true;

    const fetchEvents = async () => {
      try {
        setLoading(true);
        const response = await api.event.getUpcomingEvents();
        if (!isMounted) return;

        if (response.data && Array.isArray(response.data)) {
          setEvents(response.data);
          setMapMarkers(
            // Haritada yalnızca katılınabilen etkinlikler: geçmiş ve tamamlanmışlar gösterilmez
            getUpcomingEvents(response.data)
              .filter((event) => event.latitude && event.longitude)
              .map((event) => ({
                position: [parseFloat(event.latitude), parseFloat(event.longitude)],
                popupContent: event.title || t('common.untitledEvent'),
                eventId: event.eventId,
                event,
              }))
          );
        } else {
          setError('errors.unexpectedFormat');
        }
      } catch (err) {
        if (!isMounted) return;
        setError('errors.eventsLoad');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchEvents();
    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ana sayfada yalnızca en yakın tarihli 3 yaklaşan etkinlik gösterilir; harita ve sayaçlar tüm veriyi kullanır
  const upcomingPreview = getUpcomingEvents(events).slice(0, UPCOMING_PREVIEW_COUNT);

  const stats = {
    activeEvents: getUpcomingEvents(events).length,
    completedEvents: events.filter((e) => e.isCompleted).length,
    volunteers: events.reduce((sum, e) => sum + getParticipantCount(e), 0),
  };

  // Footer'daki "Etkinlik Haritası" bağlantısıyla gelindiyse haritaya kaydır
  useEffect(() => {
    if (location.hash === '#etkinlik-haritasi') {
      mapSectionRef.current?.scrollIntoView({ block: 'start' });
    }
  }, [location.hash]);

  const scrollToMap = () => {
    mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCreateFromHero = () => {
    if (!api.auth.isAuthenticated()) {
      navigate('/register');
      return;
    }
    scrollToMap();
    toast(t('home.pickLocationToast'), {
      icon: <FiMapPin size={18} className="text-warning-accent" aria-hidden="true" />,
    });
  };

  const handleCreateEvent = (location) => {
    if (location) {
      navigate('/create-event', { state: { location } });
    }
  };

  return (
    <div>
      <Hero stats={stats} loading={loading} onExplore={scrollToMap} onCreate={handleCreateFromHero} />

      <div className="relative max-w-content mx-auto px-4 lg:px-6 py-10">
        {/* Geniş ekranda harita bölümünün iki yanındaki boşluğu dolduran siluetler */}
        <SideScenery className="hidden min-[1500px]:block absolute top-24 -left-[280px] w-[260px] h-[520px] pointer-events-none" />
        <SideScenery side="right" className="hidden min-[1500px]:block absolute top-40 -right-[280px] w-[260px] h-[520px] pointer-events-none" />
        <section id="etkinlik-haritasi" ref={mapSectionRef} className="mb-12 scroll-mt-20">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-4">
            <div>
              <h2 className="text-title-md text-ink">{t('home.map.title')}</h2>
              <p className="text-ink-muted text-body-sm mt-1">
                {t('home.map.hint')}
              </p>
            </div>
          </div>
          <div className="card overflow-hidden">
            <div className="relative h-[420px] sm:h-[550px] lg:h-[650px]">
              <div className="absolute inset-0">
                <Map
                  center={MAP_DEFAULT_CENTER}
                  zoom={3}
                  markers={mapMarkers}
                  onLocationSelect={() => {}}
                  onCreateEvent={handleCreateEvent}
                />
              </div>
            </div>
            {mapMarkers.length === 0 && !loading && (
              <div className="px-4 py-3 bg-notice border-t border-line text-ink text-body-sm">
                {t('home.map.empty')}
              </div>
            )}
          </div>
        </section>

        <section>
          <div className="flex items-end justify-between gap-3 mb-4">
            <h2 className="text-title-md text-ink">{t('home.upcoming.title')}</h2>
            {!loading && !error && events.length > 0 && (
              <Link to="/etkinlikler" className="btn btn-ghost btn-sm -mr-3 hidden sm:inline-flex">
                {t('common.seeAll')} <span className="tabular-nums text-ink-muted">({events.length})</span>
                <FiArrowRight size={16} aria-hidden="true" />
              </Link>
            )}
          </div>

          {loading ? (
            <EventCardGridSkeleton count={3} />
          ) : error ? (
            <div className="alert alert-danger">{t(error)}</div>
          ) : upcomingPreview.length === 0 ? (
            <div className="card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-4">
                <Sprout className="w-16 h-16 shrink-0" />
                <p className="text-body text-ink">{t('home.upcoming.empty')}</p>
              </div>
              <button type="button" onClick={handleCreateFromHero} className="btn btn-secondary">
                <FiPlus size={20} aria-hidden="true" />
                {t('common.createEvent')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {upcomingPreview.map((event, i) => (
                <Reveal key={event.eventId} delay={i * 80} className="flex [&>*]:w-full">
                  <EventCard event={event} participantCount={getParticipantCount(event)} />
                </Reveal>
              ))}
              {/* 3'ten az yaklaşan etkinlik varsa boş kalan yere oluşturma kartı */}
              {upcomingPreview.length < UPCOMING_PREVIEW_COUNT && (
                <Reveal delay={upcomingPreview.length * 80} className="flex [&>*]:w-full">
                  <CreateEventCard onClick={handleCreateFromHero} />
                </Reveal>
              )}
            </div>
          )}

          {/* Telefonda başlık dar; bağlantı listenin altında tam genişlik buton olarak durur */}
          {!loading && !error && events.length > 0 && (
            <Link to="/etkinlikler" className="btn btn-secondary w-full mt-4 sm:hidden">
              {t('home.upcoming.seeAllEvents')} <span className="tabular-nums">({events.length})</span>
              <FiArrowRight size={18} aria-hidden="true" />
            </Link>
          )}
        </section>

        {/* Belediye, STK ve şirketler için giriş noktası */}
        <section className="mt-12 rounded-3xl bg-forest-900 text-white px-6 py-8 md:px-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex gap-4">
            <div className="hidden sm:flex w-12 h-12 shrink-0 rounded-2xl bg-white/10 text-forest-300 items-center justify-center">
              <FiBriefcase size={22} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-title-md text-white">{t('home.orgs.title')}</h2>
              <p className="mt-1 text-body text-forest-200 max-w-xl">{t('home.orgs.text')}</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Link
              to={api.auth.isAuthenticated() ? '/organizations/new' : '/register'}
              className="btn bg-white text-primary hover:bg-forest-50"
            >
              {t('orgs.create')}
            </Link>
            <Link to="/organizations" className="btn text-white ring-1 ring-inset ring-white/40 hover:bg-white/10">
              {t('home.orgs.browse')}
            </Link>
          </div>
        </section>

        <section className="mt-12" aria-labelledby="haberler-baslik">
          <div className="flex items-end justify-between gap-3 mb-4">
            <h2 id="haberler-baslik" className="text-title-md text-ink">
              {t('home.news.title')}
            </h2>
            <Link to="/blog" className="btn btn-ghost btn-sm -mr-3">
              {t('common.seeAll')}
              <FiArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {latestPosts.map((post, i) => (
              <Reveal key={post.slug} delay={i * 80} className="flex [&>*]:w-full">
                <PostCard post={post} />
              </Reveal>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default Home;
