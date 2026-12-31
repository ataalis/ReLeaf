import { useState } from "react";
import { Image, StyleProp, Text, View, ViewStyle } from "react-native";
import { EventSummary, isUpcoming } from "@/api/events";
import { observationImageUrl } from "@/api/observations";
import { eventTypeLook, EventTypeTag } from "@/components/EventTypeTag";
import { PhotoLabel } from "@/components/PhotoLabel";
import { Badge, Card, Icon, IconName, formatWhen } from "@/components/ui";
import { colors, radius, space, type } from "@/theme";

type EventCardProps = { event: EventSummary; onPress: () => void };

function statusText(event: EventSummary): string | null {
  if (event.isCompleted) return "Tamamlandı";
  return isUpcoming(event) ? null : "Tamamlanmayı bekliyor";
}

// Fotoğraf yoksa ya da yüklenemezse etkinlik türünün ikonu, türün renginde gösterilir.
// typeBadge: fotoğraf varken türü köşede küçük ikonla belirtir.
function Cover({ event, style, typeBadge }: { event: EventSummary; style: StyleProp<ViewStyle>; typeBadge?: boolean }) {
  const [failedPath, setFailedPath] = useState<string | null>(null);
  const { label, icon, fg, bg } = eventTypeLook(event.eventType);
  const path = event.coverPath;
  return (
    <View style={[{ backgroundColor: bg, alignItems: "center", justifyContent: "center", overflow: "hidden" }, style]}>
      {path && path !== failedPath ? (
        <>
          <Image
            source={{ uri: observationImageUrl(path) }}
            onError={() => setFailedPath(path)}
            resizeMode="cover"
            // Android'de büyük fotoğrafı kart boyutunda açar, bellek dolmaz
            resizeMethod="resize"
            style={{ width: "100%", height: "100%" }}
          />
          {typeBadge ? (
            <View
              accessibilityLabel={label}
              style={{
                position: "absolute",
                right: space.sm,
                bottom: space.sm,
                width: 30,
                height: 30,
                borderRadius: radius.pill,
                backgroundColor: bg,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name={icon} size={16} color={fg} />
            </View>
          ) : null}
        </>
      ) : (
        <View accessibilityLabel={label}>
          <Icon name={icon} size={30} color={fg} />
        </View>
      )}
    </View>
  );
}

function MetaRow({ icon, text, fixed }: { icon: IconName; text: string; fixed?: boolean }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexShrink: fixed ? 0 : 1 }}>
      <Icon name={icon} size={14} color={colors.muted} />
      <Text style={[type.caption, { flexShrink: 1 }]} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

// Yatay kart: solda küçük fotoğraf, sağda bilgiler
export function EventCard({ event, onPress }: EventCardProps) {
  const status = statusText(event);
  return (
    <Card onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: space.md, padding: 10 }}>
      <Cover event={event} style={{ width: 92, height: 92, borderRadius: radius.md }} />
      <View style={{ flex: 1, gap: space.xs }}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.xs }}>
          <EventTypeTag eventType={event.eventType} />
          {status ? <Badge text={status} /> : null}
        </View>
        <Text style={[type.heading, { fontSize: 15, lineHeight: 20 }]} numberOfLines={2}>
          {event.title}
        </Text>
        <MetaRow icon="calendar" text={formatWhen(event.eventDate)} />
        <View style={{ flexDirection: "row", gap: space.md }}>
          <MetaRow icon="map-pin" text={event.location} />
          <View accessibilityLabel={`${event.participantCount} katılımcı`} style={{ flexShrink: 0 }}>
            <MetaRow icon="users" text={String(event.participantCount)} fixed />
          </View>
        </View>
      </View>
    </Card>
  );
}

// İki sütunlu görünümün dar kartı: tür etiketi sığmadığı için tür ikonla gösterilir.
export function EventGridCard({ event, onPress }: EventCardProps) {
  // "Tamamlanmayı bekliyor" dar karta sığmaz
  const status = event.isCompleted ? "Tamamlandı" : isUpcoming(event) ? null : "Tamamlanmadı";
  return (
    <Card onPress={onPress} style={{ padding: 0, gap: 0, overflow: "hidden" }}>
      <Cover event={event} style={{ height: 100 }} typeBadge />
      {status ? <PhotoLabel text={status} side="left" /> : null}
      <View style={{ padding: 10, gap: space.xs }}>
        {/* Kısa başlıkta da iki satırlık yer: yan yana kartlar aynı boyda kalır */}
        <Text style={[type.heading, { fontSize: 14, lineHeight: 19, minHeight: 38 }]} numberOfLines={2}>
          {event.title}
        </Text>
        <MetaRow icon="calendar" text={formatWhen(event.eventDate)} />
        <MetaRow icon="map-pin" text={event.location} />
        <MetaRow icon="users" text={`${event.participantCount} katılımcı`} />
      </View>
    </Card>
  );
}
