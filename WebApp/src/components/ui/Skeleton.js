import React from 'react';
import i18n from '../../i18n';

// Yükleme sırasında içeriğin yerini tutan parlayan gri kutu
export const Skeleton = ({ className = '' }) => (
  <div className={`relative overflow-hidden bg-surface-muted rounded ${className}`} aria-hidden="true">
    <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/60 to-transparent" />
  </div>
);

// Ana sayfadaki etkinlik kartının iskeleti
export const EventCardSkeleton = () => (
  <div className="card overflow-hidden">
    <Skeleton className="h-[140px] rounded-none" />
    <div className="p-[14px]">
      <Skeleton className="h-5 w-24 rounded-full mb-3" />
      <Skeleton className="h-5 w-3/4 mb-3" />
      <Skeleton className="h-3.5 w-1/2 mb-2" />
      <Skeleton className="h-3.5 w-2/3 mb-2" />
      <Skeleton className="h-3.5 w-1/3" />
    </div>
  </div>
);

export const EventCardGridSkeleton = ({ count = 3 }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" role="status" aria-label={i18n.t('loading.events')}>
    {Array.from({ length: count }).map((_, i) => (
      <EventCardSkeleton key={i} />
    ))}
  </div>
);

// Kontrol panelindeki etkinlik satırının iskeleti
export const EventRowSkeleton = () => (
  <div className="border border-line rounded-2xl p-4">
    <Skeleton className="h-5 w-1/2 mb-2" />
    <Skeleton className="h-4 w-1/4 mb-3" />
    <Skeleton className="h-4 w-full mb-4" />
    <div className="flex justify-end gap-2">
      <Skeleton className="h-8 w-20" />
      <Skeleton className="h-8 w-20" />
      <Skeleton className="h-8 w-14" />
    </div>
  </div>
);

// Etkinlik detay sayfasının iskeleti
export const EventDetailsSkeleton = () => (
  <div className="max-w-content mx-auto px-4 lg:px-6 py-8" role="status" aria-label={i18n.t('loading.event')}>
    <div className="flex gap-2 mb-3">
      <Skeleton className="h-5 w-28 rounded-full" />
      <Skeleton className="h-5 w-20 rounded-full" />
    </div>
    <Skeleton className="h-8 w-2/3 mb-6" />
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6">
      <Skeleton className="h-[280px] sm:h-[400px] rounded-2xl" />
      <div className="card p-5">
        <Skeleton className="h-4 w-2/3 mb-4" />
        <Skeleton className="h-4 w-1/2 mb-4" />
        <Skeleton className="h-4 w-1/2 mb-8" />
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
    </div>
  </div>
);

// Profil sayfasının iskeleti
export const ProfileSkeleton = () => (
  <div className="max-w-content mx-auto px-4 lg:px-6 py-8" role="status" aria-label={i18n.t('loading.profile')}>
    <Skeleton className="h-8 w-48 mb-6" />
    <div className="card overflow-hidden">
      <div className="relative h-48 bg-primary-soft">
        <Skeleton className="w-32 h-32 rounded-full absolute bottom-0 left-10 translate-y-1/2 border-4 border-white" />
      </div>
      <div className="pt-20 px-8 pb-8">
        <Skeleton className="h-7 w-56 mb-3" />
        <Skeleton className="h-4 w-40 mb-4" />
        <Skeleton className="h-6 w-32 mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-40 rounded-lg" />
          <Skeleton className="h-40 rounded-lg" />
        </div>
      </div>
    </div>
  </div>
);
