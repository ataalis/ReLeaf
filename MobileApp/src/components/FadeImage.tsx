import { useRef } from "react";
import { Animated, ImageProps } from "react-native";
import { isReduceMotion } from "@/components/motion";

// Ağdan gelen fotoğraf yüklenince aniden değil, yumuşakça belirir.
export function FadeImage({ style, ...props }: Omit<ImageProps, "onLoad" | "fadeDuration">) {
  const opacity = useRef(new Animated.Value(isReduceMotion() ? 1 : 0)).current;
  return (
    <Animated.Image
      {...props}
      // Android'in kendi belirme efekti bizimkiyle üst üste binmesin
      fadeDuration={0}
      onLoad={() => Animated.timing(opacity, { toValue: 1, duration: 260, useNativeDriver: true }).start()}
      style={[style, { opacity }]}
    />
  );
}
