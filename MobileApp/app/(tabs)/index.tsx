import { Href, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { getEvents, ReleafEvent } from "@/api/events";
import { ApiError } from "@/api/client";
import { getObservations, Observation } from "@/api/observations";
import { SIGN_IN_REQUIRED } from "@/auth/messages";
import { useAuth } from "@/auth/AuthContext";
import { AppScreen, Card, Notice } from "@/components/ui";
import { colors } from "@/theme";

type Pin = { key: string; label: string; latitude: number; longitude: number; eventId?: number };

export default function MapScreen() {
  const router = useRouter();
  const { status } = useAuth();
  const [events, setEvents] = useState<ReleafEvent[]>([]);
  const [observations, setObservations] = useState<Observation[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [observationNote, setObservationNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setEvents(await getEvents());
    } catch (caught) {
      setEvents([]);
      setError(caught instanceof ApiError ? caught.message : "Etkinlikler alınamadı.");
    }

    if (status !== "signedIn") {
      setObservations([]);
      setObservationNote(SIGN_IN_REQUIRED);
      return;
    }

    try {
      setObservations(await getObservations());
      setObservationNote(null);
    } catch (caught) {
      setObservations([]);
      setObservationNote(caught instanceof ApiError ? caught.message : "Gözlemler alınamadı.");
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
    <AppScreen title="Harita" subtitle="Etkinlikler ve atık gözlemleri">
      {error ? <Notice text={error} /> : null}
      {observationNote ? <Notice text={observationNote} /> : null}
      <LocationCanvas pins={pins} />
      {events.map((item) => (
        <Pressable key={item.eventId} onPress={() => router.push(`/events/${item.eventId}` as Href)}>
          <Card>
            <Text style={{ color: colors.green, fontWeight: "700" }}>{item.title}</Text>
            <Text style={{ color: colors.muted }}>{item.location}</Text>
            <Text style={{ color: colors.text }}>
              {item.latitude.toFixed(5)}, {item.longitude.toFixed(5)}
            </Text>
          </Card>
        </Pressable>
      ))}
      {observations.map((item) => (
        <Card key={item.observationId}>
          <Text style={{ color: colors.green, fontWeight: "700" }}>Gözlem #{item.observationId}</Text>
          <Text style={{ color: colors.muted }}>{item.analysisStatus}</Text>
          <Text style={{ color: colors.text }}>
            {item.latitude.toFixed(5)}, {item.longitude.toFixed(5)}
          </Text>
        </Card>
      ))}
      {events.length === 0 && observations.length === 0 && !error ? (
        <Text style={{ color: colors.muted }}>Gösterilecek konum yok.</Text>
      ) : null}
    </AppScreen>
  );
}

function LocationCanvas({ pins }: { pins: Pin[] }) {
  if (pins.length === 0) {
    return (
      <View
        style={{
          height: 240,
          borderRadius: 16,
          backgroundColor: "#E5F0E8",
          borderWidth: 1,
          borderColor: colors.line,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ color: colors.muted }}>Konumlar burada görünür.</Text>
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
    <View
      style={{
        height: 240,
        borderRadius: 16,
        backgroundColor: "#E5F0E8",
        borderWidth: 1,
        borderColor: colors.line,
        overflow: "hidden",
      }}
    >
      {pins.map((pin) => {
        const left = ((pin.longitude - minLng) / lngSpan) * 82 + 6;
        const top = (1 - (pin.latitude - minLat) / latSpan) * 78 + 8;
        return (
          <View key={pin.key} style={{ position: "absolute", left: `${left}%`, top: `${top}%` }}>
            <View
              style={{
                width: 12,
                height: 12,
                borderRadius: 6,
                backgroundColor: pin.eventId ? colors.green : colors.greenSoft,
              }}
            />
          </View>
        );
      })}
    </View>
  );
}
