import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiCamera,
  FiCpu,
  FiTruck,
  FiUsers,
  FiMap,
  FiBarChart2,
  FiEye,
  FiShare2,
  FiHeart,
  FiTarget,
  FiCompass,
  FiMapPin,
  FiCheckCircle,
} from 'react-icons/fi';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import { getUpcomingEvents } from '../utils/events';
import Logo from '../components/ui/Logo';

// Kapaktaki dekoratif yapraklar (Home.js'teki kapakla aynı dil)
const LeafShape = ({ className }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <path d="M18 46A26.3 26.3 0 0 1 46 18A26.3 26.3 0 0 1 18 46Z" fill="currentColor" />
  </svg>
);

const IconCircle = ({ icon: Icon }) => (
  <div className="w-12 h-12 shrink-0 rounded-full bg-primary-soft text-primary flex items-center justify-center">
    <Icon size={22} aria-hidden="true" />
  </div>
);

const steps = [
  { key: 'photo', icon: FiCamera },
  { key: 'ai', icon: FiCpu },
  { key: 'action', icon: FiTruck },
];

const audiences = [
  { key: 'volunteers', icon: FiUsers },
  { key: 'citizens', icon: FiMap },
  { key: 'municipalities', icon: FiBarChart2, soon: true },
];

const values = [
  { key: 'transparency', icon: FiEye },
  { key: 'data', icon: FiShare2 },
  { key: 'community', icon: FiHeart },
];

const getParticipantCount = (event) => event.participantCount || event.participants?.length || 0;

const StatTile = ({ icon: Icon, value, label }) => (
  <div className="card p-4 flex items-center gap-3">
    <IconCircle icon={Icon} />
    <div>
      <div className="text-metric text-ink tabular-nums">{value}</div>
      <div className="text-body-sm text-ink-muted">{label}</div>
    </div>
  </div>
);

const About = () => {
  const { t } = useTranslation();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statsFailed, setStatsFailed] = useState(false);

  useEffect(() => {
    let isMounted = true;
    api.event
      .getUpcomingEvents()
      .then((response) => {
        if (!isMounted) return;
        if (Array.isArray(response.data)) setEvents(response.data);
        else setStatsFailed(true);
      })
      .catch(() => isMounted && setStatsFailed(true))
      .finally(() => isMounted && setLoading(false));
    return () => {
      isMounted = false;
    };
  }, []);

  const stats = {
    activeEvents: getUpcomingEvents(events).length,
    completedEvents: events.filter((e) => e.isCompleted).length,
    volunteers: events.reduce((sum, e) => sum + getParticipantCount(e), 0),
  };
  const show = (value) => (loading ? '–' : value);
  const isAuthenticated = api.auth.isAuthenticated();

  return (
    <div>
      {/* Kapak */}
      <section className="relative overflow-hidden bg-gradient-to-b from-forest-900 to-forest-700 text-white">
        <LeafShape className="absolute -right-16 -top-20 w-96 h-96 text-white/[0.06] rotate-12" />
        <LeafShape className="absolute right-40 bottom-[-6rem] w-64 h-64 text-white/[0.04] -rotate-45" />
        <div className="relative max-w-content mx-auto px-4 lg:px-6 py-14 md:py-20">
          <p className="text-label text-forest-300 uppercase tracking-wider">{t('nav.about')}</p>
          <h1 className="mt-3 max-w-2xl text-[34px] md:text-[44px] font-bold leading-[1.1] tracking-[-0.02em] text-white">
            {t('about.hero.title')}
          </h1>
          <p className="mt-4 text-[17px] leading-relaxed text-forest-100 max-w-xl">
            {t('about.hero.subtitle')}
          </p>
        </div>
      </section>

      <div className="max-w-content mx-auto px-4 lg:px-6 py-12 space-y-16">
        {/* Biz kimiz / Amacımız */}
        <section className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-10 items-center">
          <div className="space-y-8">
            <div className="flex gap-4">
              <IconCircle icon={FiCompass} />
              <div>
                <h2 className="text-title-md text-ink">{t('about.who.title')}</h2>
                <p className="mt-2 text-body text-ink-muted max-w-xl">
                  {t('about.who.text')}
                </p>
              </div>
            </div>
            <div className="flex gap-4">
              <IconCircle icon={FiTarget} />
              <div>
                <h2 className="text-title-md text-ink">{t('about.goal.title')}</h2>
                <p className="mt-2 text-body text-ink-muted max-w-xl">
                  {t('about.goal.text')}
                </p>
              </div>
            </div>
          </div>
          <div className="hidden lg:flex items-center justify-center">
            <div className="w-64 h-64 rounded-full bg-forest-50 ring-1 ring-line flex items-center justify-center">
              <Logo className="w-36 h-36" />
            </div>
          </div>
        </section>

        {/* Rakamlarla reLeaf */}
        <section aria-labelledby="rakamlar-baslik">
          <h2 id="rakamlar-baslik" className="text-title-md text-ink mb-4">
            {t('about.numbers.title')}
          </h2>
          {statsFailed ? (
            <p className="text-body-sm text-ink-muted">{t('about.numbers.failed')}</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatTile icon={FiMapPin} value={show(stats.activeEvents)} label={t('home.stats.active')} />
              <StatTile icon={FiUsers} value={show(stats.volunteers)} label={t('home.stats.volunteers')} />
              <StatTile icon={FiCheckCircle} value={show(stats.completedEvents)} label={t('home.stats.completed')} />
            </div>
          )}
        </section>

        {/* Nasıl çalışır */}
        <section aria-labelledby="nasil-baslik">
          <h2 id="nasil-baslik" className="text-title-md text-ink mb-4">
            {t('about.how.title')}
          </h2>
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {steps.map((step, i) => (
              <li key={step.key} className="card p-5">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-primary text-white text-label flex items-center justify-center tabular-nums">
                    {i + 1}
                  </span>
                  <step.icon size={20} className="text-forest-600" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-title-sm text-ink">{t(`about.how.${step.key}.title`)}</h3>
                <p className="mt-1 text-body-sm text-ink-muted">{t(`about.how.${step.key}.text`)}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Kimin için */}
        <section aria-labelledby="kimin-baslik">
          <h2 id="kimin-baslik" className="text-title-md text-ink mb-4">
            {t('about.audiences.title')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {audiences.map((item) => (
              <div key={item.key} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <IconCircle icon={item.icon} />
                  {item.soon && (
                    <span className="rounded-full bg-warning-bg text-warning text-badge px-2.5 py-[3px]">
                      {t('about.soon')}
                    </span>
                  )}
                </div>
                <h3 className="mt-4 text-title-sm text-ink">{t(`about.audiences.${item.key}.title`)}</h3>
                <p className="mt-1 text-body-sm text-ink-muted">{t(`about.audiences.${item.key}.text`)}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Değerlerimiz */}
        <section aria-labelledby="degerler-baslik">
          <h2 id="degerler-baslik" className="text-title-md text-ink mb-4">
            {t('about.values.title')}
          </h2>
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {values.map((item) => (
              <li key={item.key} className="flex gap-3">
                <item.icon size={22} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <h3 className="text-title-sm text-ink">{t(`about.values.${item.key}.title`)}</h3>
                  <p className="mt-1 text-body-sm text-ink-muted">{t(`about.values.${item.key}.text`)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Kapanış */}
        <section className="rounded-3xl bg-forest-900 text-white px-6 py-10 md:px-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <h2 className="text-title-lg text-white">{t('footer.motto')}</h2>
            <p className="mt-2 text-body text-forest-200 max-w-lg">
              {t('about.cta.text')}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link to="/#etkinlik-haritasi" className="btn bg-white text-primary hover:bg-forest-50">
              {t('home.hero.join')}
            </Link>
            {!isAuthenticated && (
              <Link to="/register" className="btn text-white ring-1 ring-inset ring-white/40 hover:bg-white/10">
                {t('auth.register.submit')}
              </Link>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default About;
