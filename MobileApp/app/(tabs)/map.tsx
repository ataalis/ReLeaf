import { Href, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { getUpcomingEvents, ReleafEvent } from "@/api/events";
import { ApiError } from "@/api/client";
import { getObservations, Observation } from "@/api/observations";
import { SIGN_IN_REQUIRED } from "@/auth/messages";
import { useAuth } from "@/auth/AuthContext";
import { EventCard } from "@/components/EventCard";
import { ObservationCard } from "@/components/ObservationCard";
import { FadeInUp } from "@/components/motion";
import { AppScreen, EmptyState, LoadingState, Notice, SectionHeader } from "@/components/ui";
import { colors, radius, space, type } from "@/theme";

type Pin = { key: string; label: string; latitude: number; longitude: number; eventId?: number };

export default function MapScreen() {
  const router = useRouter();
  const { status } = useAuth();
  const [events, setEvents] = useState<ReleafEvent[]>([]);
  const [observations, setObservations] = useState<Observation[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [observationNote, setObservationNote] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setEvents(await getUpcomingEvents());
    } catch (caught) {
      setEvents([]);
      setError(caught instanceof ApiError ? caught.message : "Etkinlikler alınamadı.");
    }

    if (status !== "signedIn") {
      setObservations([]);
      setObservationNote(SIGN_IN_REQUIRED);
      setLoading(false);
      return;
    }

    try {
      setObservations(await getObservations());
      setObservationNote(null);
    } catch (caught) {
      setObservations([]);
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

  const pins: Pin[] = [
    ...events.map((item) => ({
      key: `event-${item.eventId}`,
      label: item.title,
      latitude: item.latitude,
      longitude: item.longitude,
      eventId: item.eventId,
    })),
    ...observations.map((item) => ({
      key: `obs-${item.observationId}`,
      label: item.analysisStatus,
      latitude: item.latitude,
      longitude: item.longitude,
    })),
  ];

  return (
    <AppScreen title="Harita" subtitle="Etkinlikler ve atık gözlemleri" onRefresh={load}>
      {error ? <Notice text={error} tone="error" /> : null}
      {observationNote ? <Notice text={observationNote} /> : null}
      <Legend />
      {loading ? (
        <View style={canvasStyle}>
          <LoadingState text="Konumlar yükleniyor" />
        </View>
      ) : (
        <LocationCanvas pins={pins} />
      )}

      {!loading && events.length > 0 ? (
        <>
          <SectionHeader title={`Etkinlikler (${events.length})`} />
          {events.map((item, index) => (
            <FadeInUp key={item.eventId} index={index}>
              <EventCard event={item} onPress={() => router.push(`/events/${item.eventId}` as Href)} />
            </FadeInUp>
          ))}
        </>
      ) : null}
      {!loading && observations.length > 0 ? (
        <>
          <SectionHeader title={`Gözlemler (${observations.length})`} />
          {observations.map((item, index) => (
            <FadeInUp key={item.observationId} index={index}>
              <ObservationCard observation={item} />
            </FadeInUp>
          ))}
        </>
      ) : null}
      {!loading && events.length === 0 && observations.length === 0 && !error ? (
        <EmptyState icon="map-outline" title="Gösterilecek konum yok" text="Etkinlik ve gözlemler eklendikçe burada görünür." />
      ) : null}
    </AppScreen>
  );
}

const canvasStyle = {
  height: 260,
  borderRadius: radius.lg,
  backgroundColor: colors.greenTint,
  borderWidth: 1,
  borderColor: colors.line,
  overflow: "hidden" as const,
  justifyContent: "center" as const,
};

function Legend() {
  return (
    <View style={{ flexDirection: "row", gap: space.lg }}>
      <LegendItem color={colors.green} label="Etkinlik" />
      <LegendItem color={colors.observation} label="Gözlem" />
    </View>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: space.xs + 2 }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
      <Text style={type.caption}>{label}</Text>
    </View>
  );
}

// Gerçek harita bileşeni henüz yok: noktalar koordinatlarına göre göreli konumlandırılır.
function LocationCanvas({ pins }: { pins: Pin[] }) {
  if (pins.length === 0) {
    return (
      <View style={[canvasStyle, { alignItems: "center" }]}>
        <Text style={type.caption}>Konumlar burada görünür.</Text>
      </View>
    );
  }

  const lats = pins.map((pin) => pin.latitude);
  const lngs = pins.map((pin) => pin.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const latSpan = maxLat - minLat || 1;
  const lngSpan = maxLng - minLng || 1;

  return (
    <View style={canvasStyle}>
      {pins.map((pin) => {
        const left = ((pin.longitude - minLng) / lngSpan) * 82 + 6;
        const top = (1 - (pin.latitude - minLat) / latSpan) * 78 + 8;
        return (
          <View key={pin.key} style={{ position: "absolute", left: `${left}%`, top: `${top}%` }}>
            <View
              style={{
                width: 14,
                height: 14,
                borderRadius: 7,
                borderWidth: 2,
                borderColor: colors.white,
                backgroundColor: pin.eventId ? colors.green : colors.observation,
              }}
            />
          </View>
        );
      })}
      <Text style={[type.caption, { position: "absolute", bottom: space.sm, right: space.md, fontSize: 11 }]}>
        Konum önizlemesi
      </Text>
    </View>
  );
}
