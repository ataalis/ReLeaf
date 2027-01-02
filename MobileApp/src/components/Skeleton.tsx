import { ReactNode, useEffect, useRef } from "react";
import { Animated, DimensionValue, Easing, StyleProp, useWindowDimensions, View, ViewStyle } from "react-native";
import { useReduceMotion } from "@/components/motion";
import { colors, radius, space } from "@/theme";

const BAND = 140;

// Taslakları saran kutu: üzerinden ara ara yumuşak bir ışık geçer. Ekran okuyucu yalnızca label'ı okur.
export function SkeletonGroup({
  label = "Yükleniyor",
  style,
  children,
}: {
  label?: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { width } = useWindowDimensions();
  const still = useReduceMotion();
  const sweep = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (still) return;
    sweep.setValue(0);
    const loop = Animated.loop(
      Animated.timing(sweep, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [still, sweep]);

  return (
    <View accessible accessibilityLabel={label} accessibilityState={{ busy: true }} style={[{ overflow: "hidden" }, style]}>
      {children}
      {still ? null : (
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: 0,
            width: BAND,
            backgroundImage: "linear-gradient(to right, rgba(255, 255, 255, 0), rgba(255, 255, 255, 0.65), rgba(255, 255, 255, 0))",
            transform: [{ translateX: sweep.interpolate({ inputRange: [0, 1], outputRange: [-BAND, width] }) }],
          }}
        />
      )}
    </View>
  );
}

/** Gelecek içeriğin yerini tutan gri parça */
export function Bone({ width = "100%", height, round = radius.sm }: { width?: DimensionValue; height: number; round?: number }) {
  return <View style={{ width, height, borderRadius: round, backgroundColor: colors.skeleton }} />;
}

/** Solunda yuvarlak ya da kare görsel olan liste satırları */
export function RowBones({ count, size, round = radius.pill }: { count: number; size: number; round?: number }) {
  return (
    <View>
      {Array.from({ length: count }, (_, index) => (
        <View
          key={index}
          style={{ flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: space.md }}
        >
          <Bone width={size} height={size} round={round} />
          <View style={{ flex: 1, gap: space.sm }}>
            <Bone width={index % 2 === 0 ? "55%" : "68%"} height={14} />
            <Bone width="38%" height={11} />
          </View>
        </View>
      ))}
    </View>
  );
}
