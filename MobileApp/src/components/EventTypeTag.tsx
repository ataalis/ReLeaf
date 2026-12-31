import { Text, View } from "react-native";
import { IconName } from "@/components/ui";
import { eventTypeColors, font, radius } from "@/theme";

type EventType = keyof typeof eventTypeColors;

const EVENT_TYPES: Record<EventType, { label: string; icon: IconName }> = {
  temizlik: { label: "Çevre Temizliği", icon: "trash-2" },
  kiyi: { label: "Kıyı ve Su Temizliği", icon: "droplet" },
  agaclandirma: { label: "Ağaçlandırma", icon: "sprout" },
  egitim: { label: "Çevre Eğitimi", icon: "book-open" },
  diger: { label: "Diğer", icon: "calendar" },
};

export const EVENT_TYPE_KEYS = Object.keys(EVENT_TYPES);

function asEventType(value: string): EventType {
  return value in EVENT_TYPES ? (value as EventType) : "diger";
}

/** Etkinlik türünün adı, ikonu ve renkleri (fg: yazı ve ikon, bg: zemin) */
export function eventTypeLook(eventType: string): { label: string; icon: IconName; fg: string; bg: string } {
  const key = asEventType(eventType);
  return { ...EVENT_TYPES[key], ...eventTypeColors[key] };
}

export function EventTypeTag({ eventType }: { eventType: string }) {
  const { label, fg, bg } = eventTypeLook(eventType);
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
      <Text style={{ fontSize: 11, fontFamily: font.semibold, color: fg }}>{label}</Text>
    </View>
  );
}
