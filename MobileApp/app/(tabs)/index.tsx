import { Href, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { ApiError } from "@/api/client";
import { getUpcomingEvents, getUserEvents, ReleafEvent } from "@/api/events";
import { getMyObservations, Observation } from "@/api/observations";
import { useAuth } from "@/auth/AuthContext";
import { EventCard } from "@/components/EventCard";
import { ObservationCard } from "@/components/ObservationCard";
import { FadeInUp, PressableScale } from "@/components/motion";
import {
  AppScreen,
  EmptyState,
  Icon,
  LoadingState,
  Notice,
  PrimaryButton,
  SectionHeader,
  StatTile,
} from "@/components/ui";
import { colors, radius, space, type } from "@/theme";

const PREVIEW_COUNT = 3;

export default function HomeScreen() {
  const router = useRouter();
  const { status, user } = useAuth();
  const [upcoming, setUpcoming] = useState<ReleafEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [mine, setMine] = useState<Observation[] | null>(null);
  const [joined, setJoined] = useState<ReleafEvent[] | null>(null);
  const [personalError, setPersonalError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setEventsLoading(true);
    setEventsError(null);
    try {
      setUpcoming(await getUpcomingEvents());
    } catch (caught) {
      setUpcoming([]);
      setEventsError(caught instanceof ApiError ? caught.message : "Etkinlikler alınamadı.");
    } finally {
      setEventsLoading(false);
    }

    if (!user) {
      setMine(null);
      setJoined(null);
      return;
    }
    setPersonalError(null);
    try {
      const [observations, events] = await Promise.all([getMyObservations(), getUserEvents(user.userId)]);
      setMine(observations);
      setJoined(events);
    } catch (caught) {
      setMine(null);
      setJoined(null);
      setPersonalError(caught instanceof ApiError ? caught.message : "Katkı bilgileri alınamadı.");
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      if (status === "loading") {
        return;
      }
      load();
    }, [load, status]),
  );

  const signedIn = status === "signedIn" && user != null;
  const recent = [...(mine ?? [])]
    .sort((a, b) => new Date(b.capturedAt).getTime() - new Date(a.capturedAt).getTime())
    .slice(0, PREVIEW_COUNT);

  return (
    <AppScreen
      title={signedIn ? `Merhaba, ${user.name}` : "ReLeaf'e hoş geldin"}
      subtitle="Çevreni gözlemle, bildir ve temizlik etkinliklerine katıl."
      onRefresh={load}
    >
      <ReportAction onPress={() => router.push({ pathname: "/capture", params: { launch: String(Date.now()) } })} />

      <SectionHeader title="Katkıların" />
      {signedIn ? (
        <>
          {personalError ? <Notice text={personalError} tone="error" /> : null}
          <View style={{ flexDirection: "row", gap: space.md }}>
            <StatTile label="Gözlem" value={mine?.length ?? null} icon="camera-outline" />
            <StatTile label="Etkinlik" value={joined?.length ?? null} icon="people-outline" />
            <StatTile
              label="Tamamlanan"
              value={joined ? joined.filter((item) => item.isCompleted).length : null}
              icon="checkmark-done-outline"
            />
          </View>
        </>
      ) : (
        <EmptyState
          icon="stats-chart-outline"
          title="Katkılarını görmek için giriş yap"
          text="Gözlem ve etkinlik sayıların hesabına bağlı tutulur."
          action={<PrimaryButton title="Giriş yap" variant="secondary" onPress={() => router.push("/login")} />}
        />
      )}

      {signedIn ? (
        <>
          <SectionHeader title="Son bildirimlerin" />
          {mine == null && !personalError ? (
            <LoadingState />
          ) : recent.length > 0 ? (
            recent.map((item, index) => (
              <FadeInUp key={item.observationId} index={index}>
                <ObservationCard observation={item} />
              </FadeInUp>
            ))
          ) : (
            <EmptyState icon="leaf-outline" title="Henüz bildirim yok" text="İlk kirlilik bildirimini Bildir sekmesinden yapabilirsin." />
          )}
        </>
      ) : null}

      <SectionHeader title="Yaklaşan etkinlikler" actionLabel="Tümü" onAction={() => router.push("/events")} />
      {eventsError ? <Notice text={eventsError} tone="error" /> : null}
      {eventsLoading ? (
        <LoadingState />
      ) : upcoming.length > 0 ? (
        upcoming
          .slice(0, PREVIEW_COUNT)
          .map((item, index) => (
            <FadeInUp key={item.eventId} index={index}>
              <EventCard event={item} onPress={() => router.push(`/events/${item.eventId}` as Href)} />
            </FadeInUp>
          ))
      ) : !eventsError ? (
        <EmptyState icon="calendar-outline" title="Yaklaşan etkinlik yok" />
      ) : null}
    </AppScreen>
  );
}

function ReportAction({ onPress }: { onPress: () => void }) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({
        backgroundColor: pressed ? colors.greenDark : colors.green,
        borderRadius: radius.xl,
        padding: space.xl - 4,
        flexDirection: "row",
        alignItems: "center",
        gap: space.lg,
      })}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: radius.pill,
          backgroundColor: "rgba(255,255,255,0.16)",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name="camera" size={24} color={colors.white} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type.title, { color: colors.white, fontSize: 18 }]}>Kirlilik bildir</Text>
        <Text style={{ color: "rgba(255,255,255,0.8)", fontSize: 14 }}>Fotoğraf çek, konumu ekle, gönder.</Text>
      </View>
      <Icon name="arrow-forward" size={20} color={colors.white} />
    </PressableScale>
  );
}
