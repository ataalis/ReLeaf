import { Text, View } from "react-native";
import { IconName } from "@/components/ui";
import { eventTypeColors, font, radius } from "@/theme";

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

export function eventTypeIcon(eventType: string): IconName {
  return EVENT_TYPES[asEventType(eventType)].icon;
}

export function EventTypeTag({ eventType }: { eventType: string }) {
  const key = asEventType(eventType);
  const { fg, bg } = eventTypeColors[key];
  return (
    <View
      style={{
        alignSelf: "flex-start",
        paddingVertical: 3,
        paddingHorizontal: 10,
        borderRadius: radius.pill,
        backgroundColor: bg,
      }}
    >
      <Text style={{ fontSize: 11, fontFamily: font.semibold, color: fg }}>{EVENT_TYPES[key].label}</Text>
    </View>
  );
}
