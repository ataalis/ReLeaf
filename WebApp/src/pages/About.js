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
  {
    icon: FiCamera,
    title: 'Fotoğrafla ve işaretle',
    text: 'Gördüğün çöp alanının fotoğrafını çek; konumu haritaya otomatik düşsün.',
  },
  {
    icon: FiCpu,
    title: 'Yapay zeka analiz etsin',
    text: 'Model, fotoğraftaki atığın ne kadarının geri dönüştürülebilir olduğunu tahmin eder.',
  },
  {
    icon: FiTruck,
    title: 'Harekete geçilsin',
    text: 'Gönüllüler temizlik etkinliği düzenler, belediyeler sorunlu bölgeleri önceliklendirir.',
  },
];

const audiences = [
  {
    icon: FiUsers,
    title: 'Gönüllüler',
    text: 'Çevre temizliği, ağaç dikimi ve sahil temizliği etkinliklerini bul, katıl ya da kendin düzenle. Katkın puan ve rozetlerle görünür olsun.',
  },
  {
    icon: FiMap,
    title: 'Vatandaşlar',
    text: 'Paylaşılan fotoğraflarla oluşan kirlilik ısı haritasını incele, yaşadığın yerdeki belediyenin performansını değerlendir.',
  },
  {
    icon: FiBarChart2,
    title: 'Belediyeler',
    text: 'Kirlenen bölgeleri tespit et; toplama aracı sıklığı ve rota önerileriyle kaynaklarını en çok ihtiyaç olan yere yönlendir.',
    soon: true,
  },
];

const values = [
  {
    icon: FiEye,
    title: 'Şeffaflık',
    text: 'Kirlilik verisi herkesin görebileceği bir haritada durur.',
  },
  {
    icon: FiShare2,
    title: 'Veriyle karar',
    text: 'Tahmin yerine sahadan gelen fotoğraf ve ölçümlerle hareket ederiz.',
  },
  {
    icon: FiHeart,
    title: 'Topluluk',
    text: 'Değişim, aynı mahallede yaşayan insanların bir araya gelmesiyle başlar.',
  },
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
          <p className="text-label text-forest-300 uppercase tracking-wider">Hakkımızda</p>
          <h1 className="mt-3 max-w-2xl text-[34px] md:text-[44px] font-bold leading-[1.1] tracking-[-0.02em] text-white">
            Türkiye'nin çöp sorununu veriyle çözüyoruz.
          </h1>
          <p className="mt-4 text-[17px] leading-relaxed text-forest-100 max-w-xl">
            reLeaf; vatandaşların fotoğraflarını, gönüllülerin emeğini ve belediyelerin imkânlarını aynı
            haritada buluşturan bir çevre istihbarat platformu.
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
                <h2 className="text-title-md text-ink">Biz kimiz?</h2>
                <p className="mt-2 text-body text-ink-muted max-w-xl">
                  Sokakta, parkta ya da sahilde gördüğümüz çöpün çoğu zaman kimsenin kaydına girmediğini fark
                  ettik. reLeaf bu görünmeyen sorunu görünür kılmak için doğdu: her fotoğraf bir veri noktası,
                  her etkinlik somut bir adım.
                </p>
              </div>
            </div>
            <div className="flex gap-4">
              <IconCircle icon={FiTarget} />
              <div>
                <h2 className="text-title-md text-ink">Amacımız</h2>
                <p className="mt-2 text-body text-ink-muted max-w-xl">
                  Kirliliğin nerede ve ne yoğunlukta olduğunu herkesin görebileceği bir haritaya dökmek,
                  gönüllüleri harekete geçirmek ve belediyelerin toplama hizmetlerini ihtiyaca göre
                  planlamasına yardım etmek.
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
            Rakamlarla reLeaf
          </h2>
          {statsFailed ? (
            <p className="text-body-sm text-ink-muted">Güncel rakamlar şu an yüklenemedi.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatTile icon={FiMapPin} value={show(stats.activeEvents)} label="Aktif etkinlik" />
              <StatTile icon={FiUsers} value={show(stats.volunteers)} label="Gönüllü katılımı" />
              <StatTile icon={FiCheckCircle} value={show(stats.completedEvents)} label="Tamamlanan etkinlik" />
            </div>
          )}
        </section>

        {/* Nasıl çalışır */}
        <section aria-labelledby="nasil-baslik">
          <h2 id="nasil-baslik" className="text-title-md text-ink mb-4">
            Nasıl çalışır?
          </h2>
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {steps.map((step, i) => (
              <li key={step.title} className="card p-5">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-primary text-white text-label flex items-center justify-center tabular-nums">
                    {i + 1}
                  </span>
                  <step.icon size={20} className="text-forest-600" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-title-sm text-ink">{step.title}</h3>
                <p className="mt-1 text-body-sm text-ink-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Kimin için */}
        <section aria-labelledby="kimin-baslik">
          <h2 id="kimin-baslik" className="text-title-md text-ink mb-4">
            Kimin için?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {audiences.map((item) => (
              <div key={item.title} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <IconCircle icon={item.icon} />
                  {item.soon && (
                    <span className="rounded-full bg-warning-bg text-warning text-badge px-2.5 py-[3px]">
                      Yakında
                    </span>
                  )}
                </div>
                <h3 className="mt-4 text-title-sm text-ink">{item.title}</h3>
                <p className="mt-1 text-body-sm text-ink-muted">{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Değerlerimiz */}
        <section aria-labelledby="degerler-baslik">
          <h2 id="degerler-baslik" className="text-title-md text-ink mb-4">
            Değerlerimiz
          </h2>
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {values.map((item) => (
              <li key={item.title} className="flex gap-3">
                <item.icon size={22} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <h3 className="text-title-sm text-ink">{item.title}</h3>
                  <p className="mt-1 text-body-sm text-ink-muted">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Kapanış */}
        <section className="rounded-3xl bg-forest-900 text-white px-6 py-10 md:px-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <h2 className="text-title-lg text-white">Doğa için, birlikte.</h2>
            <p className="mt-2 text-body text-forest-200 max-w-lg">
              Yakınındaki bir etkinliğe katıl ya da ilk temizliği sen başlat.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link to="/#etkinlik-haritasi" className="btn bg-white text-primary hover:bg-forest-50">
              Etkinliklere katıl
            </Link>
            {!isAuthenticated && (
              <Link to="/register" className="btn text-white ring-1 ring-inset ring-white/40 hover:bg-white/10">
                Kayıt ol
              </Link>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default About;
