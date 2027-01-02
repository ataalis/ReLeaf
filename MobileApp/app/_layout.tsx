import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { AuthProvider } from "@/auth/AuthContext";
import { OpeningScreen } from "@/components/OpeningScreen";
import { colors, font } from "@/theme";

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  // Yazı tipi yüklenemezse uygulama sistem yazı tipiyle açılır.
  const fontsReady = fontsLoaded || fontError != null;

  return (
    <AuthProvider>
      {fontsReady ? (
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.card },
            headerTintColor: colors.green,
            headerTitleStyle: { fontFamily: font.semibold, color: colors.text },
            headerBackTitleStyle: { fontFamily: font.regular },
            headerShadowVisible: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="login" options={{ title: "Giriş" }} />
          <Stack.Screen name="register" options={{ title: "Kayıt" }} />
          <Stack.Screen name="events/[id]" options={{ title: "Etkinlik" }} />
          <Stack.Screen name="events/participants" options={{ title: "Katılımcılar" }} />
          <Stack.Screen name="events/add-photo" options={{ title: "Fotoğraf ekle" }} />
        </Stack>
      ) : null}
      <OpeningScreen fontsReady={fontsReady} />
    </AuthProvider>
  );
}
