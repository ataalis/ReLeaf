import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { getUpcomingEvents, ReleafEvent } from "@/api/events";
import { ApiError } from "@/api/client";
import { getObservations, Observation } from "@/api/observations";
import { SIGN_IN_REQUIRED } from "@/auth/messages";
import { useAuth } from "@/auth/AuthContext";
import { PressableScale } from "@/components/motion";
import { AppScreen, Icon, LoadingState, Notice } from "@/components/ui";
import { colors, font, radius, shadow, space, type } from "@/theme";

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
    <AppScreen title="Harita" subtitle="Etkinlikler ve atık gözlemleri" onRefresh={load} fill>
      {error ? <Notice text={error} tone="error" /> : null}
      {observationNote ? <Notice text={observationNote} /> : null}
      <View style={canvasStyle}>
        {loading ? <LoadingState text="Konumlar yükleniyor" /> : <LocationPins pins={pins} />}
        <View style={{ position: "absolute", top: space.md, right: space.md }}>
          <EventsButton count={events.length} onPress={() => router.push("/events")} />
        </View>
        <Legend />
        <Text style={[type.caption, { position: "absolute", bottom: space.xl, right: space.md, fontSize: 11 }]}>
          Konum önizlemesi
        </Text>
      </View>
    </AppScreen>
  );
}

const canvasStyle = {
  flex: 1,
  minHeight: 320,
  borderRadius: radius.lg,
  backgroundColor: colors.greenTint,
  borderWidth: 1,
  borderColor: colors.line,
  overflow: "hidden" as const,
  justifyContent: "center" as const,
};

// Etkinlikler burada listelenmez; buton Etkinlikler sekmesini açar. Sayı bilinmiyorsa gösterilmez.
function EventsButton({ count, onPress }: { count: number; onPress: () => void }) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `Etkinlikler, ${count} yaklaşan etkinlik` : "Etkinlikler"}
      style={({ pressed }) => ({
        height: 44,
        paddingHorizontal: 14,
        borderRadius: radius.pill,
        backgroundColor: pressed ? colors.surface : colors.card,
        boxShadow: shadow.raised,
        flexDirection: "row",
        alignItems: "center",
        gap: space.sm,
      })}
    >
      <Icon name="calendar" size={18} color={colors.green} />
      <Text style={{ color: colors.green, fontFamily: font.semibold, fontSize: 14 }}>Etkinlikler</Text>
      {count > 0 ? (
        <View
          style={{
            minWidth: 22,
            paddingVertical: 2,
            paddingHorizontal: 6,
            borderRadius: radius.pill,
            backgroundColor: colors.green,
            alignItems: "center",
          }}
        >
          <Text style={{ color: colors.white, fontFamily: font.semibold, fontSize: 12 }}>
            {count > 999 ? "999+" : count}
          </Text>
        </View>
      ) : null}
    </PressableScale>
  );
}

function Legend() {
  return (
    <View
      style={{
        position: "absolute",
        left: space.md,
        bottom: space.md,
        flexDirection: "row",
        gap: space.md,
        paddingVertical: space.sm,
        paddingHorizontal: space.md,
        borderRadius: radius.md,
        backgroundColor: colors.card,
        boxShadow: shadow.raised,
      }}
    >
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
function LocationPins({ pins }: { pins: Pin[] }) {
  if (pins.length === 0) {
    return (
      <Text style={[type.caption, { textAlign: "center", paddingHorizontal: space.xl }]}>
        Etkinlik ve gözlemler eklendikçe burada görünür.
      </Text>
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
    // Kenar boşlukları noktaların butonun ve lejantın altında kalmasını önler.
    <View style={{ position: "absolute", top: 72, bottom: 72, left: space.lg, right: space.xl + space.sm }}>
      {pins.map((pin) => {
        const left = ((pin.longitude - minLng) / lngSpan) * 100;
        const top = (1 - (pin.latitude - minLat) / latSpan) * 100;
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
    </View>
  );
}
