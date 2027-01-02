import { Redirect, Tabs, useIsFocused } from "expo-router";
import { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/auth/AuthContext";
import { confirmLeaveCapture } from "@/capture/leaveGuard";
import { BounceOnFocus, haptic, TabFade } from "@/components/motion";
import { Icon, IconName } from "@/components/ui";
import { colors, font, radius } from "@/theme";

function tint(color: unknown): string {
  return typeof color === "string" ? color : colors.muted;
}

function tabIcon(name: IconName) {
  return ({ color, focused }: { color: unknown; focused: boolean }) => (
    <BounceOnFocus focused={focused}>
      <Icon name={name} size={24} color={tint(color)} />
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

// isActiveTab: üstüne etkinlik detayı gibi bir sayfa açılması sekme değişimi sayılmaz
function TabScene({ isActiveTab, children }: { isActiveTab: () => boolean; children: ReactNode }) {
  return (
    <TabFade focused={useIsFocused()} hidden={() => !isActiveTab()}>
      {children}
    </TabFade>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { entered } = useAuth();

  // İlk açılışta ve çıkıştan sonra
  if (!entered) return <Redirect href="/welcome" />;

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
      screenLayout={({ route, navigation, children }) => {
        // Harita Android'de saydamlaşamaz, kararıp açılırdı
        if (route.name === "map") return <>{children}</>;
        const isActiveTab = () => {
          const state = navigation.getState();
          return state.routes[state.index].key === route.key;
        };
        return <TabScene isActiveTab={isActiveTab}>{children}</TabScene>;
      }}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarActiveTintColor: colors.green,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: 11, fontFamily: font.semibold },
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
        options={{ title: "Ana Sayfa", tabBarIcon: tabIcon("home") }}
      />
      <Tabs.Screen
        name="map"
        options={{ title: "Harita", tabBarIcon: tabIcon("map") }}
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
        options={{ title: "Etkinlikler", tabBarIcon: tabIcon("calendar") }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: "Profil", tabBarIcon: tabIcon("user") }}
      />
    </Tabs>
  );
}
