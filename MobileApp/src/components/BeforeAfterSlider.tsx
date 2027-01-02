import { useRef, useState } from "react";
import { PanResponder, View } from "react-native";
import { observationImageUrl } from "@/api/observations";
import { FadeImage } from "@/components/FadeImage";
import { PhotoLabel } from "@/components/PhotoLabel";
import { Icon } from "@/components/ui";
import { colors, radius, shadow } from "@/theme";

const HANDLE = 40;
const clamp = (value: number) => Math.min(1, Math.max(0, value));

// "Sonra" altta, "önce" üstte ve çizginin soluna kadar görünür. Yalnızca yatay hareketi
// yakalar; dikey harekette sayfa kaymaya devam eder.
export function BeforeAfterSlider({ before, after, height }: { before: string; after: string; height: number }) {
  const [width, setWidth] = useState(0);
  const [ratio, setRatio] = useState(0.5);
  const live = useRef({ width: 0, ratio: 0.5, start: 0.5 });

  function move(next: number) {
    live.current.ratio = clamp(next);
    setRatio(live.current.ratio);
  }

  const [pan] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy }) => Math.abs(dx) > 4 && Math.abs(dx) > Math.abs(dy),
      onPanResponderGrant: () => {
        live.current.start = live.current.ratio;
      },
      onPanResponderMove: (_, { dx }) => {
        if (live.current.width > 0) move(live.current.start + dx / live.current.width);
      },
      onPanResponderTerminationRequest: () => false,
    }),
  );

  const image = { position: "absolute", top: 0, left: 0, width, height } as const;

  return (
    <View
      {...pan.panHandlers}
      onLayout={(event) => {
        live.current.width = event.nativeEvent.layout.width;
        setWidth(event.nativeEvent.layout.width);
      }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Önce ve sonra fotoğraflarını karşılaştır"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(ratio * 100), text: `Önce %${Math.round(ratio * 100)}` }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={({ nativeEvent }) => move(ratio + (nativeEvent.actionName === "increment" ? 0.1 : -0.1))}
      style={{ height, borderRadius: radius.lg, overflow: "hidden", backgroundColor: colors.greenTint }}
    >
      <FadeImage source={{ uri: observationImageUrl(after) }} resizeMethod="resize" style={image} />
      <View style={{ position: "absolute", top: 0, left: 0, height, width: width * ratio, overflow: "hidden" }}>
        <FadeImage source={{ uri: observationImageUrl(before) }} resizeMethod="resize" style={image} />
      </View>
      <PhotoLabel text="Önce" side="left" />
      <PhotoLabel text="Sonra" side="right" tone="green" />
      <View
        pointerEvents="none"
        style={{ position: "absolute", top: 0, bottom: 0, left: width * ratio - 1, width: 2, backgroundColor: colors.white }}
      />
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: (height - HANDLE) / 2,
          left: width * ratio - HANDLE / 2,
          width: HANDLE,
          height: HANDLE,
          borderRadius: radius.pill,
          backgroundColor: colors.white,
          boxShadow: shadow.raised,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name="chevron-left" size={16} color={colors.green} />
        <Icon name="chevron-right" size={16} color={colors.green} />
      </View>
    </View>
  );
}
