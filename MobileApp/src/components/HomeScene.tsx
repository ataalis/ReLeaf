import { ReactNode, useEffect, useRef } from "react";
import { Animated, Easing, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useReduceMotion } from "@/components/motion";
import { colors, radius, space, type } from "@/theme";

// Ana sayfanın üstündeki manzara. Resim dosyası yerine basit şekillerle çizilir: tepeler büyük
// dairelerin üst kısmıdır. Ölçüler 390 genişliğindeki çizime göredir ve ekran genişliğiyle büyür.
const DESIGN_WIDTH = 390;
const SCENE_HEIGHT = 300;
/** Sayfadaki ilk kartın manzaranın üstüne bindiği yükseklik */
export const SCENE_OVERLAP = 44;

/** Durum çubuğu hariç yükseklik */
export function sceneHeight(screenWidth: number): number {
  return (SCENE_HEIGHT * screenWidth) / DESIGN_WIDTH;
}

type DayPart = "morning" | "day" | "evening" | "night";

type Palette = {
  sky: [string, string];
  light: string;
  cloud: string;
  far: string;
  sea: string;
  middle: string;
  near: string;
  ground: string;
  tree: string;
  turbine: string;
  text: string;
  darkSky: boolean;
  /** Güneşin ya da ayın tabandan yüksekliği */
  lightHeight: number;
};

const PALETTES: Record<DayPart, Palette> = {
  morning: {
    sky: ["#CFE6EE", "#FBEBD3"],
    light: "#FFD98A",
    cloud: "#FFFFFF",
    far: "#BBD9C2",
    sea: "#9CCBD3",
    middle: "#8CC2A0",
    near: "#4E8D69",
    ground: colors.green,
    tree: "#234F3C",
    turbine: "#FFFFFF",
    text: colors.greenDark,
    darkSky: false,
    lightHeight: 160,
  },
  day: {
    sky: ["#BFE3EE", "#EAF5EC"],
    light: "#FFE08A",
    cloud: "#FFFFFF",
    far: "#A9D2B5",
    sea: "#7FBFD0",
    middle: "#74B48C",
    near: "#3F7F5C",
    ground: colors.green,
    tree: "#183D2D",
    turbine: "#FFFFFF",
    text: colors.greenDark,
    darkSky: false,
    lightHeight: 205,
  },
  evening: {
    sky: ["#2C3E63", "#F0A77B"],
    light: "#FFD9A0",
    cloud: "#E9C3B4",
    far: "#7B6C86",
    sea: "#C98D86",
    middle: "#50607A",
    near: "#2B4A4C",
    ground: colors.greenDark,
    tree: "#16302B",
    turbine: "#FBE9DD",
    text: colors.white,
    darkSky: true,
    lightHeight: 150,
  },
  night: {
    sky: ["#0E1B33", "#2F4A63"],
    light: "#F3EFD9",
    cloud: "#4A607B",
    far: "#2C4658",
    sea: "#3A5F78",
    middle: "#1F3F48",
    near: "#173631",
    ground: "#0B1F17",
    tree: "#0E2A22",
    turbine: "#B9C8D2",
    text: colors.white,
    darkSky: true,
    lightHeight: 205,
  },
};

function dayPart(hour: number): DayPart {
  if (hour >= 5 && hour < 10) return "morning";
  if (hour >= 10 && hour < 17) return "day";
  return hour >= 17 && hour < 20 ? "evening" : "night";
}

/** Gökyüzü koyuysa saat ve pil simgeleri açık renk olmalı */
export function hasDarkSky(now: Date): boolean {
  return PALETTES[dayPart(now.getHours())].darkSky;
}

export function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour < 5 || hour >= 22) return "İyi geceler";
  if (hour < 11) return "Günaydın";
  return hour < 17 ? "İyi günler" : "İyi akşamlar";
}

type HillShape = { x: number; top: number; r: number };

const FAR_LEFT: HillShape = { x: 80, top: 150, r: 220 };
const FAR_RIGHT: HillShape = { x: 345, top: 160, r: 210 };
const MIDDLE: HillShape = { x: 320, top: 128, r: 330 };
const NEAR: HillShape = { x: 70, top: 112, r: 340 };
const GROUND: HillShape = { x: 250, top: 78, r: 700 };

function hillHeight({ x, top, r }: HillShape, at: number): number {
  return top - r + Math.sqrt(r * r - (at - x) * (at - x));
}

// Kazanılan ağaçların dikildiği yerler; sırayla dolar, ilk ağaçlar en görünür yerlere gelir.
const TREE_SPOTS: { hill: HillShape; x: number; size: number }[] = [
  { hill: NEAR, x: 66, size: 1 },
  { hill: GROUND, x: 300, size: 1.05 },
  { hill: NEAR, x: 104, size: 0.8 },
  { hill: GROUND, x: 205, size: 0.95 },
  { hill: NEAR, x: 32, size: 0.85 },
  { hill: GROUND, x: 352, size: 1.15 },
  { hill: NEAR, x: 138, size: 0.95 },
  { hill: GROUND, x: 256, size: 0.85 },
  { hill: GROUND, x: 168, size: 1.1 },
  { hill: NEAR, x: 84, size: 0.7 },
  { hill: GROUND, x: 327, size: 0.8 },
  { hill: NEAR, x: 10, size: 0.95 },
  { hill: GROUND, x: 230, size: 1.1 },
  { hill: GROUND, x: 378, size: 0.9 },
  { hill: NEAR, x: 120, size: 0.7 },
];

const STARS = [
  [24, 268], [88, 210], [150, 282], [186, 232], [214, 270], [262, 288], [290, 246], [338, 276], [372, 222], [120, 190],
];

function Hill({ hill, color, unit }: { hill: HillShape; color: string; unit: number }) {
  const size = 2 * hill.r * unit;
  return (
    <View
      style={{
        position: "absolute",
        left: (hill.x - hill.r) * unit,
        bottom: (hill.top - 2 * hill.r) * unit,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
      }}
    />
  );
}

function Triangle({ width, height, bottom, color }: { width: number; height: number; bottom: number; color: string }) {
  return (
    <View
      style={{
        position: "absolute",
        bottom,
        width: 0,
        height: 0,
        borderLeftWidth: width / 2,
        borderRightWidth: width / 2,
        borderBottomWidth: height,
        borderLeftColor: "transparent",
        borderRightColor: "transparent",
        borderBottomColor: color,
      }}
    />
  );
}

// Ekrana gelince yerden büyüyerek çıkar
export function Tree({ x, base, size, color, delay, still }: { x: number; base: number; size: number; color: string; delay: number; still: boolean }) {
  const grow = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => {
    if (still) {
      grow.setValue(1);
      return;
    }
    const animation = Animated.spring(grow, { toValue: 1, delay, speed: 6, bounciness: 9, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [delay, grow, still]);

  return (
    <Animated.View
      style={{
        position: "absolute",
        left: x - 14 * size,
        bottom: base - 3 * size,
        width: 28 * size,
        height: 48 * size,
        alignItems: "center",
        transformOrigin: "bottom",
        transform: [{ scale: grow }],
      }}
    >
      <View style={{ position: "absolute", bottom: 0, width: 4 * size, height: 12 * size, backgroundColor: color }} />
      <Triangle width={28 * size} height={24 * size} bottom={9 * size} color={color} />
      <Triangle width={20 * size} height={22 * size} bottom={24 * size} color={color} />
    </Animated.View>
  );
}

function useLoop(duration: number, running: boolean): Animated.Value {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!running) return;
    value.setValue(0);
    const loop = Animated.loop(
      Animated.timing(value, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [duration, running, value]);
  return value;
}

function Turbine({ x, base, height, duration, color, running }: { x: number; base: number; height: number; duration: number; color: string; running: boolean }) {
  const turn = useLoop(duration, running);
  const blade = height * 0.58;
  const thickness = Math.max(2.5, height * 0.06);
  // Üç kanat eş olduğu için üçte bir tur yeter; döngünün başa dönüşü görünmez
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ["20deg", "140deg"] });
  return (
    <View style={{ position: "absolute", left: x - blade, bottom: base, width: 2 * blade, height: height + blade, alignItems: "center" }}>
      <View
        style={{
          position: "absolute",
          bottom: 0,
          width: thickness,
          height,
          borderTopLeftRadius: thickness / 2,
          borderTopRightRadius: thickness / 2,
          backgroundColor: color,
        }}
      />
      <Animated.View style={{ position: "absolute", top: 0, width: 2 * blade, height: 2 * blade, transform: [{ rotate }] }}>
        {[0, 120, 240].map((angle) => (
          <View
            key={angle}
            style={{ position: "absolute", width: 2 * blade, height: 2 * blade, alignItems: "center", transform: [{ rotate: `${angle}deg` }] }}
          >
            <View style={{ width: thickness, height: blade, borderRadius: thickness, backgroundColor: color }} />
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

function Cloud({ bottom, size, start, duration, color, width, running }: { bottom: number; size: number; start: number; duration: number; color: string; width: number; running: boolean }) {
  const drift = useLoop(duration, running);
  // Ekranın bir ucundan çıkıp öbüründen girer; start ilk konumunu belirler
  const from = -60 * size;
  const end = start + (width - from);
  const split = (width - start) / (end - start);
  const translateX = drift.interpolate({
    inputRange: [0, split, split + 0.0001, 1],
    outputRange: [start, width, from, start],
  });
  return (
    <Animated.View style={{ position: "absolute", left: 0, bottom, width: 50 * size, height: 24 * size, opacity: 0.75, transform: [{ translateX }] }}>
      <View style={{ position: "absolute", bottom: 0, width: 50 * size, height: 13 * size, borderRadius: 7 * size, backgroundColor: color }} />
      <View style={{ position: "absolute", bottom: 3 * size, left: 9 * size, width: 17 * size, height: 17 * size, borderRadius: 9 * size, backgroundColor: color }} />
      <View style={{ position: "absolute", bottom: 3 * size, left: 21 * size, width: 21 * size, height: 21 * size, borderRadius: 11 * size, backgroundColor: color }} />
    </Animated.View>
  );
}

export function HomeScene({
  now,
  title,
  text,
  trees,
  active,
}: {
  now: Date;
  title: string;
  text: ReactNode;
  /** Manzaraya dikilecek ağaç sayısı; yer bitince artmaz */
  trees: number;
  /** Sayfa görünmüyorken hareket durur */
  active: boolean;
}) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const still = useReduceMotion();
  const palette = PALETTES[dayPart(now.getHours())];
  const unit = width / DESIGN_WIDTH;
  const running = active && !still;
  const planted = TREE_SPOTS.slice(0, trees);
  const renderTrees = (hill: HillShape) =>
    planted.map((spot, index) =>
      spot.hill === hill ? (
        <Tree
          key={index}
          x={spot.x * unit}
          base={hillHeight(hill, spot.x) * unit}
          size={spot.size * unit}
          color={palette.tree}
          delay={300 + index * 90}
          still={still}
        />
      ) : null,
    );

  return (
    <View style={{ height: sceneHeight(width) + insets.top }}>
      {/* iOS'ta aşağı çekince üstte açılan boşluk da gökyüzü renginde olsun */}
      <View style={{ position: "absolute", top: -600, left: 0, right: 0, height: 601, backgroundColor: palette.sky[0] }} />
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          overflow: "hidden",
          backgroundColor: palette.sky[0],
          backgroundImage: `linear-gradient(to bottom, ${palette.sky[0]}, ${palette.sky[1]} 65%)`,
        }}
      >
        {palette === PALETTES.night
          ? STARS.map(([x, y]) => (
              <View
                key={x}
                style={{ position: "absolute", left: x * unit, bottom: y * unit, width: 2.5, height: 2.5, borderRadius: 2, opacity: 0.8, backgroundColor: colors.white }}
              />
            ))
          : null}
        <View
          style={{
            position: "absolute",
            left: 272 * unit,
            bottom: (palette.lightHeight - 24) * unit,
            width: 48 * unit,
            height: 48 * unit,
            borderRadius: 24 * unit,
            backgroundColor: palette.light,
          }}
        />
        <Cloud bottom={236 * unit} size={1.1 * unit} start={250 * unit} duration={90000} color={palette.cloud} width={width} running={running} />
        <Cloud bottom={184 * unit} size={0.8 * unit} start={190 * unit} duration={130000} color={palette.cloud} width={width} running={running} />
        <Hill hill={FAR_LEFT} color={palette.far} unit={unit} />
        <Hill hill={FAR_RIGHT} color={palette.far} unit={unit} />
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 104 * unit, backgroundColor: palette.sea }} />
        <Hill hill={MIDDLE} color={palette.middle} unit={unit} />
        <Turbine x={262 * unit} base={(hillHeight(MIDDLE, 262) - 2) * unit} height={58 * unit} duration={3600} color={palette.turbine} running={running} />
        <Turbine x={334 * unit} base={(hillHeight(MIDDLE, 334) - 2) * unit} height={76 * unit} duration={4400} color={palette.turbine} running={running} />
        <Hill hill={NEAR} color={palette.near} unit={unit} />
        {renderTrees(NEAR)}
        <Hill hill={GROUND} color={palette.ground} unit={unit} />
        {renderTrees(GROUND)}
      </View>
      <View style={{ paddingTop: insets.top + space.lg, paddingHorizontal: space.screen, gap: space.xs }}>
        <Text accessibilityRole="header" style={[type.display, { color: palette.text }]} numberOfLines={2}>
          {title}
        </Text>
        <Text style={[type.caption, { color: palette.text, fontSize: 14, lineHeight: 20, maxWidth: "62%" }]}>{text}</Text>
      </View>
      {/* Sayfa zemini, kartın bindiği yerde yuvarlak köşeyle başlar */}
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: -1,
          height: space.xl,
          borderTopLeftRadius: radius.xl,
          borderTopRightRadius: radius.xl,
          backgroundColor: colors.background,
        }}
      />
    </View>
  );
}
