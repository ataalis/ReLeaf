import { Tabs } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { confirmLeaveCapture } from "@/capture/leaveGuard";
import { BounceOnFocus, haptic } from "@/components/motion";
import { Icon, IconName } from "@/components/ui";
import { colors, radius } from "@/theme";

function tint(color: unknown): string {
  return typeof color === "string" ? color : colors.muted;
}

function tabIcon(active: IconName, inactive: IconName) {
  return ({ color, focused }: { color: unknown; focused: boolean }) => (
    <BounceOnFocus focused={focused}>
      <Icon name={focused ? active : inactive} size={24} color={tint(color)} />
    </BounceOnFocus>
  );
}

// Çekim sekmesi: çubuğun içinde kalan, öne çıkan yeşil buton (Android'de taşma/kesilme yok).
function CaptureIcon({ focused }: { focused: boolean }) {
  return (
    <BounceOnFocus focused={focused}>
    <View
      style={{
        width: 56,
        height: 40,
        borderRadius: radius.xl,
        backgroundColor: focused ? colors.greenDark : colors.green,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon name="camera" size={22} color={colors.white} />
    </View>
    </BounceOnFocus>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenListeners={({ navigation, route }) => ({
        tabPress: (e) => {
          haptic.select();
          if (route.name === "capture") {
            // Çekim sekmesi: fotoğraf yoksa ekran kamerayı açar (launch parametresi).
            e.preventDefault();
            navigation.navigate("capture", { launch: String(Date.now()) });
            return;
          }
          // Çekim ekranında gönderilmemiş fotoğraf varsa önce onay sorulur.
          if (confirmLeaveCapture(() => navigation.navigate(route.name))) {
            e.preventDefault();
          }
        },
      })}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.green,
        tabBarInactiveTintColor: colors.subtle,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.line,
          // Sabit yükseklik alt güvenli alanı yok sayıyordu; inset eklenir, padding'i kütüphane verir.
          height: 64 + insets.bottom,
          paddingTop: 8,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "Ana Sayfa", tabBarIcon: tabIcon("home", "home-outline") }}
      />
      <Tabs.Screen
        name="map"
        options={{ title: "Harita", tabBarIcon: tabIcon("map", "map-outline") }}
      />
      <Tabs.Screen
        name="capture"
        options={{
          title: "Bildir",
          tabBarAccessibilityLabel: "Kirlilik bildir",
          tabBarLabel: () => null,
          tabBarIconStyle: { width: 56, height: 40 },
          tabBarIcon: ({ focused }) => <CaptureIcon focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="events"
        options={{ title: "Etkinlikler", tabBarIcon: tabIcon("calendar", "calendar-outline") }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: "Profil", tabBarIcon: tabIcon("person", "person-outline") }}
      />
    </Tabs>
  );
}
