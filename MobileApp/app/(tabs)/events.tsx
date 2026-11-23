import { Href, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ApiError } from "@/api/client";
import { getCompletedEvents, getUpcomingEvents, ReleafEvent } from "@/api/events";
import { AppScreen, Card, Notice, formatWhen } from "@/components/ui";
import { colors } from "@/theme";

export default function EventsScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<"upcoming" | "completed">("upcoming");
  const [items, setItems] = useState<ReleafEvent[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setItems(mode === "upcoming" ? await getUpcomingEvents() : await getCompletedEvents());
    } catch (caught) {
      setItems([]);
      setError(caught instanceof ApiError ? caught.message : "Etkinlikler alınamadı.");
    }
  }, [mode]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <AppScreen title="Etkinlikler" subtitle="Liste herkese açık">
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Filter title="Yaklaşan" active={mode === "upcoming"} onPress={() => setMode("upcoming")} />
        <Filter title="Tamamlanan" active={mode === "completed"} onPress={() => setMode("completed")} />
      </View>
      {error ? <Notice text={error} /> : null}
      {items.map((item) => (
        <Pressable key={item.eventId} onPress={() => router.push(`/events/${item.eventId}` as Href)}>
          <Card>
            <Text style={{ color: colors.green, fontSize: 18, fontWeight: "700" }}>{item.title}</Text>
            <Text style={{ color: colors.text }}>{formatWhen(item.eventDate)}</Text>
            <Text style={{ color: colors.muted }}>{item.location}</Text>
            <Text style={{ color: colors.muted }}>{item.participants?.length ?? 0} katılımcı</Text>
          </Card>
        </Pressable>
      ))}
      {items.length === 0 && !error ? <Text style={{ color: colors.muted }}>Etkinlik yok.</Text> : null}
    </AppScreen>
  );
}

function Filter({ title, active, onPress }: { title: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 20,
        backgroundColor: active ? colors.green : colors.card,
        borderWidth: 1,
        borderColor: colors.line,
      }}
    >
      <Text style={{ color: active ? "#FFFFFF" : colors.text, fontWeight: "600" }}>{title}</Text>
    </Pressable>
  );
}
