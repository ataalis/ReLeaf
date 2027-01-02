import { useState } from "react";
import { Animated, useWindowDimensions, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/theme";

// Karşılama, kayıt ve giriş ekranlarındaki fidan. Ölçüler fidanın dibinden, 1 ölçeğe göredir.
// Yaprak iki köşesi yuvarlak karedir, kök yuvarlak bir çerçevenin tek köşesidir; çizim paketi gerekmez.

const LEAF = ["#2D6A4F", "#3F7F5C", "#52977A", "#74B48C"];
const ROOT = "#4F8A6B";
const WATERED_ROOT = "#8ED4EE";
const GROUND_RADIUS = 900;
const PEBBLES = [
  { x: -134, y: 36, r: 6 },
  { x: 118, y: 52, r: 8 },
  { x: -106, y: 112, r: 5 },
  { x: 104, y: 124, r: 5 },
  { x: 136, y: 24, r: 4 },
  { x: -88, y: 206, r: 7 },
  { x: 86, y: 226, r: 5 },
];
const ROOTS_HEIGHT = 180;

type Value = number | Animated.AnimatedInterpolation<number>;

export type SaplingMotion = {
  /** 0: dört yaprak, 1: altı yaprak */
  grow: Animated.Value;
  /** 0-1: suyun köklerde indiği yer */
  water: Animated.Value;
  /** Damla değince kısa süre 1 olur */
  squash: Animated.Value;
  /** Sahnenin yeri ve ölçeği */
  translateY: Value;
  scale: Value;
};

/** Kayıt ve giriş ekranlarında çizimin ve formun yeri. Kayıt sonrası ekran aynı yerden başlar. */
export function useFormSceneLayout() {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const room = Math.min(190, Math.max(96, height * 0.2));
  const base = insets.top + room - 20;
  return { base, scale: (base - insets.top) / 190, sheetTop: insets.top + room };
}

export function SaplingScene({
  base,
  scale,
  seedling,
  motion,
}: {
  /** Toprağın ekranın üstünden uzaklığı */
  base: number;
  scale: number;
  /** Yalnızca iki yapraklı ilk hali */
  seedling?: boolean;
  motion?: SaplingMotion;
}) {
  const { width, height } = useWindowDimensions();
  const [still] = useState(() => new Animated.Value(0));
  const grow = motion?.grow ?? still;
  const between = (from: number, to: number) => grow.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
  const sunY = seedling ? 88 : 118;

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, overflow: "hidden", backgroundColor: colors.greenTint }}
    >
      <Animated.View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width,
          height: base,
          transformOrigin: "50% 100%",
          transform: [{ translateY: motion?.translateY ?? 0 }, { scale: motion?.scale ?? scale }],
        }}
      >
        <Disc x={width / 2} y={base - sunY} r={116} color="#FBE7B8" />
        <Disc x={width / 2} y={base - sunY} r={80} color="#FFD98A" />

        <Animated.View
          style={{
            position: "absolute",
            left: width / 2,
            top: 0,
            width: 1,
            height: base,
            transformOrigin: "50% 100%",
            transform: motion
              ? [
                  { scaleX: motion.squash.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] }) },
                  { scaleY: motion.squash.interpolate({ inputRange: [0, 1], outputRange: [1, 0.93] }) },
                ]
              : [],
          }}
        >
          {/* Uzarken toprağın altında kalan kısmı da çıkar */}
          <Animated.View
            style={{
              position: "absolute",
              left: -4,
              bottom: seedling ? -84 : 0,
              width: 8,
              height: 176,
              borderRadius: 4,
              backgroundColor: LEAF[0],
              transform: [{ translateY: seedling ? 0 : between(48, 0) }],
            }}
          />
          {seedling ? (
            <LeafPair y={-92} size={50} left={LEAF[3]} right={LEAF[2]} />
          ) : (
            <>
              <LeafPair y={between(-64, -60)} size={54} scale={between(1, 0.85)} left={LEAF[1]} right={LEAF[0]} />
              <LeafPair y={between(-82, -113)} size={54} scale={grow} left={LEAF[2]} right={LEAF[1]} />
              <LeafPair y={between(-128, -176)} size={58} left={LEAF[3]} right={LEAF[2]} />
            </>
          )}
        </Animated.View>

        <Disc x={width / 2} y={base - 4 + GROUND_RADIUS} r={GROUND_RADIUS} color={colors.green} />
        {PEBBLES.map(({ x, y, r }) => (
          <Disc key={`${x}`} x={width / 2 + x} y={base + y} r={r} color={colors.greenSoft} />
        ))}
        <View style={{ position: "absolute", left: width / 2, top: base - 4, width: 1, height: 1 }}>
          <Roots color={ROOT} />
        </View>
        {motion ? <WateredRoots x={width / 2} y={base - 4} water={motion.water} /> : null}
      </Animated.View>
      {/* Daire ekranın altına yetmezse */}
      <View style={{ position: "absolute", top: Math.min(height, base + GROUND_RADIUS), right: 0, bottom: 0, left: 0, backgroundColor: colors.green }} />
    </View>
  );
}

function Disc({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  return (
    <View style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: r, backgroundColor: color }} />
  );
}

function LeafPair({ y, size, scale = 1, left, right }: { y: Value; size: number; scale?: Value; left: string; right: string }) {
  const leaf: ViewStyle = { position: "absolute", bottom: 0, width: size, height: size };
  const round = size * 0.55;
  return (
    <Animated.View style={{ position: "absolute", bottom: 0, left: 0, width: 1, height: 1, transform: [{ translateY: y }, { scale }] }}>
      <View
        style={{
          ...leaf,
          right: 0,
          bottom: -5,
          borderTopRightRadius: round,
          borderBottomLeftRadius: round,
          backgroundColor: left,
        }}
      />
      <View
        style={{
          ...leaf,
          left: 0,
          borderTopLeftRadius: round,
          borderBottomRightRadius: round,
          backgroundColor: right,
          transformOrigin: "0% 100%",
          transform: [{ rotate: "4deg" }],
        }}
      />
    </Animated.View>
  );
}

function Roots({ color }: { color: string }) {
  return (
    <>
      <View style={{ position: "absolute", left: -2.5, top: 0, width: 5, height: 150, borderRadius: 3, backgroundColor: color }} />
      <Root side={1} top={4} width={88} height={56} color={color} />
      <Root side={-1} top={4} width={102} height={76} color={color} />
      <Root side={1} top={20} width={60} height={92} color={color} />
      <Root side={-1} top={20} width={60} height={114} color={color} />
    </>
  );
}

function Root({ side, top, width, height, color }: { side: 1 | -1; top: number; width: number; height: number; color: string }) {
  // Köşesi yuvarlak çerçevenin yalnızca bir alt köşesi görünür
  return (
    <View style={{ position: "absolute", top, left: side === 1 ? -2 : 2 - width, width, height, overflow: "hidden" }}>
      <View
        style={{
          position: "absolute",
          bottom: 0,
          [side === 1 ? "left" : "right"]: 0,
          width: 2 * width,
          height: 2 * height,
          borderRadius: Math.min(width, height),
          borderWidth: 4,
          borderColor: color,
        }}
      />
    </View>
  );
}

// Pencere aşağı inerken içerik aynı ölçüde yukarı çıkar: kökler yerinde durur, mavi kısmı yukarıdan aşağı açılır.
function WateredRoots({ x, y, water }: { x: number; y: number; water: Animated.Value }) {
  const half = 110;
  return (
    <Animated.View
      style={{
        position: "absolute",
        left: x - half,
        top: y,
        width: 2 * half,
        height: ROOTS_HEIGHT,
        overflow: "hidden",
        transform: [{ translateY: water.interpolate({ inputRange: [0, 1], outputRange: [-ROOTS_HEIGHT, 0] }) }],
      }}
    >
      <Animated.View
        style={{
          position: "absolute",
          left: half,
          top: 0,
          width: 1,
          height: ROOTS_HEIGHT,
          transform: [{ translateY: water.interpolate({ inputRange: [0, 1], outputRange: [ROOTS_HEIGHT, 0] }) }],
        }}
      >
        <Roots color={WATERED_ROOT} />
      </Animated.View>
    </Animated.View>
  );
}
