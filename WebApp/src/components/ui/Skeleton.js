import React from 'react';

// Yükleme sırasında içeriğin yerini tutan parlayan gri kutu
export const Skeleton = ({ className = '' }) => (
  <div className={`relative overflow-hidden bg-gray-200 rounded ${className}`} aria-hidden="true">
    <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/60 to-transparent" />
  </div>
);

// Ana sayfadaki etkinlik kartının iskeleti
export const EventCardSkeleton = () => (
  <div className="bg-white rounded-lg shadow-md overflow-hidden border border-gray-200 p-4">
    <Skeleton className="h-6 w-3/4 mb-3" />
    <Skeleton className="h-4 w-1/3 mb-4" />
    <Skeleton className="h-4 w-full mb-2" />
    <Skeleton className="h-4 w-5/6 mb-4" />
    <Skeleton className="h-4 w-1/4 mb-4" />
    <Skeleton className="h-10 w-full rounded-md" />
  </div>
);

export const EventCardGridSkeleton = ({ count = 3 }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" role="status" aria-label="Etkinlikler yükleniyor">
    {Array.from({ length: count }).map((_, i) => (
      <EventCardSkeleton key={i} />
    ))}
  </div>
);

// Kontrol panelindeki etkinlik satırının iskeleti
export const EventRowSkeleton = () => (
  <div className="border border-gray-200 rounded-lg p-4">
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
  <div className="container mx-auto px-4 py-8" role="status" aria-label="Etkinlik yükleniyor">
    <div className="bg-white shadow-lg rounded-lg overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-2">
        <Skeleton className="h-[400px] rounded-none" />
        <div className="p-6">
          <Skeleton className="h-9 w-3/4 mb-4" />
          <div className="flex gap-3 mb-6">
            <Skeleton className="h-7 w-28 rounded-full" />
            <Skeleton className="h-7 w-20 rounded-full" />
          </div>
          <Skeleton className="h-4 w-2/3 mb-3" />
          <Skeleton className="h-4 w-1/2 mb-3" />
          <Skeleton className="h-4 w-1/2 mb-8" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      </div>
    </div>
  </div>
);

// Profil sayfasının iskeleti
export const ProfileSkeleton = () => (
  <div className="container mx-auto px-4 py-8" role="status" aria-label="Profil yükleniyor">
    <Skeleton className="h-8 w-48 mb-6" />
    <div className="bg-white shadow-md rounded-lg overflow-hidden">
      <div className="relative h-48 bg-brand-100">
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
