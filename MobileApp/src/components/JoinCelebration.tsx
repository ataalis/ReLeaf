import { useEffect, useRef } from "react";
import { Animated, Easing, Modal, Pressable, Share, Text, useWindowDimensions, View } from "react-native";
import { ReleafEvent } from "@/api/events";
import { Tree } from "@/components/HomeScene";
import { useReduceMotion } from "@/components/motion";
import { PrimaryButton } from "@/components/ui";
import { colors, font, radius, space, type } from "@/theme";

const SCENE_HEIGHT = 120;
const HILL_RADIUS = 420;
const HILL_TOP = 34;
const TREES = [
  { at: 0.28, size: 0.8, delay: 450, color: "#74B48C" },
  { at: 0.72, size: 0.85, delay: 600, color: "#74B48C" },
  { at: 0.5, size: 1.5, delay: 250, color: colors.green },
];

const LEAF_COLORS = ["#74C69D", "#B7E4C7", "#E9B44C", "#95D5B2"];
// at: ekranın soldan oranı, sway: sağa sola salınım, start: düşmeye başladığı an (0-1)
const LEAVES = Array.from({ length: 18 }, (_, index) => ({
  at: ((index * 37) % 100) / 100,
  size: 13 + ((index * 5) % 9),
  sway: (index % 2 === 0 ? 1 : -1) * (18 + ((index * 7) % 22)),
  start: ((index * 3) % 10) * 0.045,
  turn: 200 + ((index * 53) % 260),
  color: LEAF_COLORS[index % LEAF_COLORS.length],
}));

// Etkinliğe katılınca: yapraklar uçuşur, ağaç büyür, arkadaş davet edilebilir.
export function JoinCelebration({
  event,
  onClose,
}: {
  event: Pick<ReleafEvent, "title" | "eventDate" | "location">;
  onClose: () => void;
}) {
  const still = useReduceMotion();
  const { width: screenWidth } = useWindowDimensions();
  const sceneWidth = Math.min(screenWidth, 420) - 2 * space.xl - 2 * space.lg;
  const when = new Date(event.eventDate).toLocaleString("tr-TR", {
    day: "numeric",
    month: "long",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
  });

  function invite() {
    Share.share({
      message: `“${event.title}” etkinliğine katılıyorum, sen de gel!\n${when}\n${event.location}\nReLeaf uygulamasında etkinliği bulup katılabilirsin.`,
    }).catch(() => undefined);
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: space.xl, backgroundColor: colors.scrim }}>
        {/* Kartın arkasında uçuşur, yazıları kapatmaz */}
        {still ? null : <FallingLeaves />}
        <View
          accessibilityViewIsModal
          style={{
            width: sceneWidth + 2 * space.lg,
            padding: space.lg,
            borderRadius: radius.xl,
            backgroundColor: colors.card,
            alignItems: "center",
          }}
        >
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{ width: sceneWidth, height: SCENE_HEIGHT, borderRadius: radius.lg, overflow: "hidden", backgroundColor: colors.greenTint }}
          >
            {TREES.map(({ at, size, delay, color }) => {
              const x = at * sceneWidth;
              const base = HILL_TOP - HILL_RADIUS + Math.sqrt(HILL_RADIUS ** 2 - (x - sceneWidth / 2) ** 2);
              return <Tree key={at} x={x} base={base} size={size} color={color} delay={delay} still={still} />;
            })}
            <View
              style={{
                position: "absolute",
                left: sceneWidth / 2 - HILL_RADIUS,
                bottom: HILL_TOP - 2 * HILL_RADIUS,
                width: 2 * HILL_RADIUS,
                height: 2 * HILL_RADIUS,
                borderRadius: HILL_RADIUS,
                backgroundColor: "#3F7F5C",
              }}
            />
          </View>
          <Text accessibilityRole="header" style={[type.display, { fontSize: 24, lineHeight: 30, marginTop: space.lg }]}>
            Yerin hazır!
          </Text>
          <Text style={[type.body, { color: colors.muted, textAlign: "center", marginTop: space.xs }]}>{event.title}</Text>
          <Text style={[type.body, { color: colors.muted, textAlign: "center" }]}>{when}</Text>
          <View style={{ alignSelf: "stretch", marginTop: space.lg }}>
            <PrimaryButton title="Arkadaşını davet et" icon="share-2" onPress={invite} />
          </View>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            style={{ alignSelf: "stretch", minHeight: 48, alignItems: "center", justifyContent: "center", marginTop: space.xs }}
          >
            <Text style={{ fontFamily: font.semibold, fontSize: 15, color: colors.green }}>Tamam</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function FallingLeaves() {
  const { width, height } = useWindowDimensions();
  const fall = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.timing(fall, { toValue: 1, duration: 4200, easing: Easing.linear, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [fall]);

  return (
    <View pointerEvents="none" style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, overflow: "hidden" }}>
      {LEAVES.map(({ at, size, sway, start, turn, color }, index) => {
        const end = start + 0.55;
        const quarter = (end - start) / 4;
        return (
          <Animated.View
            key={index}
            style={{
              position: "absolute",
              top: -size,
              left: at * width,
              width: size,
              height: size,
              // İki köşesi yuvarlak kare yaprak gibi görünür
              borderTopLeftRadius: size,
              borderBottomRightRadius: size,
              backgroundColor: color,
              transform: [
                {
                  translateY: fall.interpolate({ inputRange: [start, end], outputRange: [-size, height + 2 * size], extrapolate: "clamp" }),
                },
                {
                  translateX: fall.interpolate({
                    inputRange: [start, start + quarter, start + 2 * quarter, start + 3 * quarter, end],
                    outputRange: [0, sway, 0, -sway, 0],
                    extrapolate: "clamp",
                  }),
                },
                { rotate: fall.interpolate({ inputRange: [start, end], outputRange: ["0deg", `${turn}deg`], extrapolate: "clamp" }) },
              ],
            }}
          />
        );
      })}
    </View>
  );
}
