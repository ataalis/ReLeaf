import { Text, View } from "react-native";
import { isUpcoming, ReleafEvent } from "@/api/events";
import { Badge, Card, Icon } from "@/components/ui";
import { colors, font, radius, space, type } from "@/theme";

function dateParts(value: string): { day: string; month: string; time: string } | null {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return {
    day: date.toLocaleDateString("tr-TR", { day: "2-digit" }),
    month: date.toLocaleDateString("tr-TR", { month: "short" }),
    time: date.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }),
  };
}

export function EventCard({ event, onPress }: { event: ReleafEvent; onPress?: () => void }) {
  const when = dateParts(event.eventDate);
  const count = event.participants?.length ?? 0;

  return (
    <Card onPress={onPress} style={{ flexDirection: "row", gap: space.md, alignItems: "center" }}>
      <View
        style={{
          width: 56,
          paddingVertical: space.sm,
          borderRadius: radius.md,
          backgroundColor: event.isCompleted ? colors.surface : colors.greenTint,
          alignItems: "center",
        }}
      >
        <Text style={{ fontSize: 20, fontFamily: font.bold, color: event.isCompleted ? colors.muted : colors.green }}>
          {when?.day ?? "—"}
        </Text>
        <Text style={{ fontSize: 12, fontFamily: font.semibold, color: colors.muted, textTransform: "uppercase" }}>
          {when?.month ?? ""}
        </Text>
      </View>
      <View style={{ flex: 1, gap: space.xs }}>
        <Text style={type.heading} numberOfLines={2}>
          {event.title}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.xs }}>
          <Icon name="map-pin" size={14} color={colors.muted} />
          <Text style={[type.caption, { flex: 1 }]} numberOfLines={1}>
            {event.location}
          </Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm, flexWrap: "wrap" }}>
          {when ? <Text style={type.caption}>{when.time}</Text> : null}
          <Badge text={`${count} katılımcı`} tone={event.isCompleted ? "neutral" : "green"} />
          {event.isCompleted ? <Badge text="Tamamlandı" /> : !isUpcoming(event) ? <Badge text="Tamamlanmayı bekliyor" /> : null}
        </View>
      </View>
      {onPress ? <Icon name="chevron-right" size={18} color={colors.subtle} /> : null}
    </Card>
  );
}
