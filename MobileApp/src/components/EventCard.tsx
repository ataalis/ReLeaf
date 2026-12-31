import { useState } from "react";
import { Image, Text, View } from "react-native";
import { EventSummary, isUpcoming } from "@/api/events";
import { observationImageUrl } from "@/api/observations";
import { Badge, Card, Icon, IconName, formatWhen } from "@/components/ui";
import { colors, eventTypeColors, font, radius, space, type } from "@/theme";

type EventType = keyof typeof eventTypeColors;

const EVENT_TYPES: Record<EventType, { label: string; icon: IconName }> = {
  temizlik: { label: "Çevre Temizliği", icon: "trash-2" },
  kiyi: { label: "Kıyı ve Su Temizliği", icon: "droplet" },
  agaclandirma: { label: "Ağaçlandırma", icon: "feather" },
  egitim: { label: "Çevre Eğitimi", icon: "book-open" },
  diger: { label: "Diğer", icon: "calendar" },
};

function asEventType(value: string): EventType {
  return value in EVENT_TYPES ? (value as EventType) : "diger";
}

// Fotoğraf yoksa ya da yüklenemezse etkinlik türünün ikonu gösterilir.
function Cover({ path, icon }: { path: string | null; icon: IconName }) {
  const [failedPath, setFailedPath] = useState<string | null>(null);
  return (
    <View style={{ height: 140, backgroundColor: colors.greenTint, alignItems: "center", justifyContent: "center" }}>
      {path && path !== failedPath ? (
        <Image
          source={{ uri: observationImageUrl(path) }}
          onError={() => setFailedPath(path)}
          resizeMode="cover"
          // Android'de büyük fotoğrafı kart boyutunda açar, bellek dolmaz
          resizeMethod="resize"
          style={{ width: "100%", height: "100%" }}
        />
      ) : (
        <Icon name={icon} size={32} color={colors.green} />
      )}
    </View>
  );
}

function MetaRow({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <Icon name={icon} size={14} color={colors.muted} />
      <Text style={[type.caption, { flex: 1 }]} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

export function EventCard({ event, onPress }: { event: EventSummary; onPress: () => void }) {
  const eventType = asEventType(event.eventType);
  const { label, icon } = EVENT_TYPES[eventType];
  const tag = eventTypeColors[eventType];

  return (
    <Card onPress={onPress} style={{ padding: 0, gap: 0, overflow: "hidden" }}>
      <Cover path={event.coverPath} icon={icon} />
      <View style={{ padding: space.card, gap: space.sm }}>
        <View
          style={{
            alignSelf: "flex-start",
            paddingVertical: 3,
            paddingHorizontal: 10,
            borderRadius: radius.pill,
            backgroundColor: tag.bg,
          }}
        >
          <Text style={{ fontSize: 11, fontFamily: font.semibold, color: tag.fg }}>{label}</Text>
        </View>
        <Text style={type.heading} numberOfLines={2}>
          {event.title}
        </Text>
        <View style={{ gap: space.xs }}>
          <MetaRow icon="calendar" text={formatWhen(event.eventDate)} />
          <MetaRow icon="map-pin" text={event.location} />
          <MetaRow icon="users" text={`${event.participantCount} katılımcı`} />
        </View>
        {event.isCompleted ? <Badge text="Tamamlandı" /> : !isUpcoming(event) ? <Badge text="Tamamlanmayı bekliyor" /> : null}
      </View>
    </Card>
  );
}
