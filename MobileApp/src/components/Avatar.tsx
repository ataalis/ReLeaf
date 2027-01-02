import { useState } from "react";
import { Text, View } from "react-native";
import { observationImageUrl } from "@/api/observations";
import { FadeImage } from "@/components/FadeImage";
import { colors, font, radius } from "@/theme";

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return letters.map((word) => word.charAt(0)).join("").toLocaleUpperCase("tr-TR") || "?";
}

// Fotoğraf yoksa ya da yüklenemezse adın baş harfleri gösterilir.
export function Avatar({
  name,
  image,
  size,
  borderColor,
}: {
  name: string;
  image: string | null;
  size: number;
  borderColor?: string;
}) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius.pill,
        borderWidth: borderColor ? 2 : 0,
        borderColor,
        backgroundColor: colors.greenTint,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      {image && image !== failedImage ? (
        <FadeImage
          source={{ uri: observationImageUrl(image) }}
          onError={() => setFailedImage(image)}
          resizeMethod="resize"
          style={{ width: "100%", height: "100%" }}
        />
      ) : (
        <Text allowFontScaling={false} style={{ fontSize: size * 0.34, fontFamily: font.semibold, color: colors.green }}>
          {initials(name)}
        </Text>
      )}
    </View>
  );
}
