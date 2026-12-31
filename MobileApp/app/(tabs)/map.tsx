import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { getUpcomingEvents, ReleafEvent } from "@/api/events";
import { ApiError } from "@/api/client";
import { getObservations, Observation } from "@/api/observations";
import { SIGN_IN_REQUIRED } from "@/auth/messages";
import { useAuth } from "@/auth/AuthContext";
import { ReleafMap } from "@/components/ReleafMap";
import { AppScreen, Notice } from "@/components/ui";

export default function MapScreen() {
  const { status } = useAuth();
  // "Haritada gör" ile gelindiğinde gidilecek konum
  const params = useLocalSearchParams<{ latitude?: string; longitude?: string; focus?: string }>();
  const target = useMemo(() => {
    if (!params.focus) return null;
    const latitude = Number(params.latitude);
    const longitude = Number(params.longitude);
    return Number.isFinite(latitude) && Number.isFinite(longitude) ? { latitude, longitude } : null;
  }, [params.focus, params.latitude, params.longitude]);
  // null: bilinmiyor (yüklenmedi, alınamadı ya da giriş yok)
  const [events, setEvents] = useState<ReleafEvent[] | null>(null);
  const [observations, setObservations] = useState<Observation[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [observationNote, setObservationNote] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setEvents(await getUpcomingEvents());
    } catch (caught) {
      setEvents(null);
      setError(caught instanceof ApiError ? caught.message : "Etkinlikler alınamadı.");
    }

    if (status !== "signedIn") {
      setObservations(null);
      setObservationNote(SIGN_IN_REQUIRED);
      setLoading(false);
      return;
    }

    try {
      setObservations(await getObservations());
      setObservationNote(null);
    } catch (caught) {
      setObservations(null);
      setObservationNote(caught instanceof ApiError ? caught.message : "Gözlemler alınamadı.");
    } finally {
      setLoading(false);
    }
  }, [status]);

  useFocusEffect(
    useCallback(() => {
      if (status === "loading") {
        return;
      }
      load();
    }, [load, status]),
  );

  return (
    <AppScreen title="Harita" subtitle="Etkinlikler ve atık gözlemleri" fill>
      {error ? <Notice text={error} tone="error" /> : null}
      {observationNote ? <Notice text={observationNote} /> : null}
      <ReleafMap target={target} events={events} observations={observations} loading={loading} onRefresh={load} />
    </AppScreen>
  );
}
