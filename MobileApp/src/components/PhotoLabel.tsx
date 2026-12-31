import { Text, View } from "react-native";
import { colors, font, radius, space } from "@/theme";

// Fotoğrafın üst köşesindeki küçük etiket
export function PhotoLabel({ text, side, tone = "dark" }: { text: string; side: "left" | "right"; tone?: "dark" | "green" }) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: space.md,
        [side]: space.md,
        paddingVertical: space.xs,
        paddingHorizontal: 10,
        borderRadius: radius.pill,
        backgroundColor: tone === "green" ? colors.green : colors.scrim,
      }}
    >
      <Text style={{ fontSize: 11, fontFamily: font.semibold, color: colors.white }}>{text}</Text>
    </View>
  );
}
