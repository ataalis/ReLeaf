import { useEffect, useRef, useState } from "react";
import { Animated, StatusBar, Text } from "react-native";
import { useAuth } from "@/auth/AuthContext";
import { Windmill } from "@/components/motion";
import { colors, space } from "@/theme";

// Yazı tipleri ve kayıtlı oturum hazırlanırken görünür, hazır olunca beklemeden kaybolur.
// Uygulama yazı tipi bu sırada henüz yüklenmediği için yazılar sistem yazı tipiyle çizilir.
export function OpeningScreen({ fontsReady }: { fontsReady: boolean }) {
  const { status } = useAuth();
  const ready = fontsReady && status !== "loading";
  const opacity = useRef(new Animated.Value(1)).current;
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    if (!ready) return;
    const fade = Animated.timing(opacity, { toValue: 0, duration: 320, useNativeDriver: true });
    fade.start(({ finished }) => finished && setClosed(true));
    return () => fade.stop();
  }, [opacity, ready]);

  if (closed) return null;
  return (
    <Animated.View
      pointerEvents={ready ? "none" : "auto"}
      accessible
      accessibilityLabel="ReLeaf açılıyor"
      style={{
        position: "absolute",
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.green,
        opacity,
      }}
    >
      {ready ? null : <StatusBar barStyle="light-content" />}
      <Windmill size={112} color={colors.white} />
      <Text style={{ marginTop: space.xl, fontSize: 34, fontWeight: "700", color: colors.white }}>ReLeaf</Text>
      <Text style={{ marginTop: space.xs, fontSize: 15, color: colors.greenTint }}>Çevren için birlikte</Text>
    </Animated.View>
  );
}
