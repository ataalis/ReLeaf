import { Href, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";
import { ApiError } from "@/api/client";
import { getPastEvents, getUpcomingEvents, ReleafEvent } from "@/api/events";
import { EventCard } from "@/components/EventCard";
import { FadeInUp } from "@/components/motion";
import { AppScreen, Chip, EmptyState, LoadingState, Notice } from "@/components/ui";
import { space } from "@/theme";

export default function EventsScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<"upcoming" | "past">("upcoming");
  const [items, setItems] = useState<ReleafEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(mode === "upcoming" ? await getUpcomingEvents() : await getPastEvents());
    } catch (caught) {
      setItems([]);
      setError(caught instanceof ApiError ? caught.message : "Etkinlikler alınamadı.");
    } finally {
      setLoading(false);
    }
  }, [mode]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <AppScreen title="Etkinlikler" subtitle="Temizlik etkinliklerine göz at ve katıl" onRefresh={load}>
      <View style={{ flexDirection: "row", gap: space.sm }}>
        <Chip title="Yaklaşan" active={mode === "upcoming"} onPress={() => setMode("upcoming")} />
        <Chip title="Geçmiş" active={mode === "past"} onPress={() => setMode("past")} />
      </View>
      {error ? <Notice text={error} tone="error" /> : null}
      {loading ? (
        <LoadingState text="Etkinlikler yükleniyor" />
      ) : (
        items.map((item, index) => (
          <FadeInUp key={`${mode}-${item.eventId}`} index={index}>
            <EventCard event={item} onPress={() => router.push(`/events/${item.eventId}` as Href)} />
          </FadeInUp>
        ))
      )}
      {!loading && items.length === 0 && !error ? (
        <EmptyState
          icon="calendar-outline"
          title={mode === "upcoming" ? "Yaklaşan etkinlik yok" : "Geçmiş etkinlik yok"}
          text="Yeni etkinlikler eklendiğinde burada listelenir."
        />
      ) : null}
    </AppScreen>
  );
}
