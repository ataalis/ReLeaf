import { Stack } from "expo-router";
import { AuthProvider } from "@/auth/AuthContext";
import { colors } from "@/theme";

export default function RootLayout() {
  return (
    <AuthProvider>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.green,
          headerTitleStyle: { fontWeight: "600", color: colors.text },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ title: "Giriş" }} />
        <Stack.Screen name="register" options={{ title: "Kayıt" }} />
        <Stack.Screen name="events/[id]" options={{ title: "Etkinlik" }} />
      </Stack>
    </AuthProvider>
  );
}
