import { useState } from "react";
import { Image, Text, View } from "react-native";
import { EventSummary, isUpcoming } from "@/api/events";
import { observationImageUrl } from "@/api/observations";
import { eventTypeIcon, EventTypeTag } from "@/components/EventTypeTag";
import { Badge, Card, Icon, IconName, formatWhen } from "@/components/ui";
import { colors, space, type } from "@/theme";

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
  return (
    <Card onPress={onPress} style={{ padding: 0, gap: 0, overflow: "hidden" }}>
      <Cover path={event.coverPath} icon={eventTypeIcon(event.eventType)} />
      <View style={{ padding: space.card, gap: space.sm }}>
        <EventTypeTag eventType={event.eventType} />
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
