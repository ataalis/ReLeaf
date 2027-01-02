import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Text, View } from "react-native";
import { Card } from "@/components/ui";
import { colors, font, radius, space, type } from "@/theme";

/** ratio: fotoğrafın gönderilen kısmı (0-1). Tamamı gidince sunucunun yanıtı beklenir. */
export function UploadProgress({ ratio }: { ratio: number }) {
  const [width, setWidth] = useState(0);
  const filled = useRef(new Animated.Value(0)).current;
  const percent = Math.round(ratio * 100);

  useEffect(() => {
    Animated.timing(filled, { toValue: ratio, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [filled, ratio]);

  return (
    <Card style={{ gap: space.md }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: space.md }}>
        <Text style={[type.heading, { fontSize: 15 }]}>{percent < 100 ? "Fotoğraf gönderiliyor" : "Kaydediliyor"}</Text>
        <Text style={{ fontFamily: font.semibold, fontSize: 15, lineHeight: 22, color: colors.green }}>%{percent}</Text>
      </View>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel="Fotoğraf gönderiliyor"
        accessibilityValue={{ min: 0, max: 100, now: percent }}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        style={{ height: 8, borderRadius: radius.pill, backgroundColor: colors.greenTint, overflow: "hidden" }}
      >
        {width > 0 ? (
          <Animated.View
            style={{
              width,
              height: "100%",
              borderRadius: radius.pill,
              backgroundColor: colors.green,
              transform: [{ translateX: filled.interpolate({ inputRange: [0, 1], outputRange: [-width, 0] }) }],
            }}
          />
        ) : null}
      </View>
    </Card>
  );
}
