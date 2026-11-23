import { Tabs } from "expo-router";
import { Text } from "react-native";
import { colors } from "@/theme";

function tint(color: unknown): string {
  return typeof color === "string" ? color : colors.muted;
}

function TabIcon({ glyph, color, size }: { glyph: string; color: unknown; size: number }) {
  return <Text style={{ color: tint(color), fontSize: size, lineHeight: size + 2 }}>{glyph}</Text>;
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.green,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.line,
          height: 62,
          paddingTop: 6,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Harita",
          tabBarIcon: ({ color, size }) => <TabIcon glyph="◎" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="events"
        options={{
          title: "Etkinlikler",
          tabBarIcon: ({ color, size }) => <TabIcon glyph="▣" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="capture"
        options={{
          title: "Çekim",
          tabBarIcon: ({ color, size }) => <TabIcon glyph="◐" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profil",
          tabBarIcon: ({ color, size }) => <TabIcon glyph="◯" color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
