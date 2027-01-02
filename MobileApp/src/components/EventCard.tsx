import { useState } from "react";
import { StyleProp, Text, View, ViewStyle } from "react-native";
import { EventSummary, isUpcoming } from "@/api/events";
import { observationImageUrl } from "@/api/observations";
import { eventTypeLook, EventTypeTag } from "@/components/EventTypeTag";
import { FadeImage } from "@/components/FadeImage";
import { PhotoLabel } from "@/components/PhotoLabel";
import { Bone } from "@/components/Skeleton";
import { Badge, Card, Icon, IconName, formatWhen } from "@/components/ui";
import { colors, font, radius, space, type } from "@/theme";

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
          <FadeImage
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

function countdown(eventDate: string): string {
  const date = new Date(eventDate);
  const today = new Date();
  // Saat farkı değil takvim günü sayılır: yarın sabahki etkinlik akşamdan bakınca da "Yarın"dır
  const days = Math.round(
    (new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() -
      new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) /
      (24 * 60 * 60 * 1000),
  );
  if (days <= 0) return "Bugün";
  return days === 1 ? "Yarın" : `${days} gün kaldı`;
}

// Ana sayfadaki büyük kart: bilgiler fotoğrafın üstünde, yaklaşan etkinliğe kalan gün köşede
export function FeaturedEventCard({ event, onPress }: EventCardProps) {
  const meta = { color: colors.white, fontFamily: font.regular, fontSize: 13, flexShrink: 1 };
  return (
    <Card onPress={onPress} style={{ padding: 0, overflow: "hidden" }}>
      <Cover event={event} style={{ height: 200, paddingBottom: event.coverPath ? 0 : 56 }} />
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          padding: space.card,
          paddingTop: space.xxl + space.md,
          gap: 6,
          // Yazı açık renkli fotoğrafta da okunsun
          backgroundImage: "linear-gradient(to bottom, rgba(16, 41, 30, 0), rgba(16, 41, 30, 0.85) 60%)",
        }}
      >
        <Text style={[type.heading, { color: colors.white, fontSize: 18 }]} numberOfLines={2}>
          {event.title}
        </Text>
        <View style={{ flexDirection: "row", gap: space.card }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Icon name="calendar" size={13} color={colors.white} />
            <Text style={meta}>{formatWhen(event.eventDate)}</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 }}>
            <Icon name="map-pin" size={13} color={colors.white} />
            <Text style={meta} numberOfLines={1}>
              {event.location}
            </Text>
          </View>
        </View>
      </View>
      <PhotoLabel text={countdown(event.eventDate)} side="left" tone="green" />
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

/** Kartlar yüklenirken aynı ölçülerde taslakları; SkeletonGroup içinde kullanılır */
export function EventCardSkeleton() {
  return (
    <Card style={{ flexDirection: "row", alignItems: "center", gap: space.md, padding: 10 }}>
      <Bone width={92} height={92} round={radius.md} />
      <View style={{ flex: 1, gap: 10 }}>
        <Bone width="45%" height={16} round={radius.pill} />
        <Bone width="90%" height={15} />
        <Bone width="60%" height={12} />
        <Bone width="75%" height={12} />
      </View>
    </Card>
  );
}

export function EventGridCardSkeleton() {
  return (
    <Card style={{ padding: 0, gap: 0, overflow: "hidden" }}>
      <Bone height={100} round={0} />
      <View style={{ padding: 10, gap: 10 }}>
        <Bone width="90%" height={14} />
        <Bone width="55%" height={14} />
        <Bone width="75%" height={11} />
        <Bone width="85%" height={11} />
        <Bone width="60%" height={11} />
      </View>
    </Card>
  );
}
