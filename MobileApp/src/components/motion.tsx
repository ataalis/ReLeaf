import * as Haptics from "expo-haptics";
import { ReactNode, useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  GestureResponderEvent,
  Platform,
  Pressable,
  PressableProps,
  StyleProp,
  View,
  ViewStyle,
} from "react-native";
import { colors } from "@/theme";

// Ortak hareket yardımcıları. Ek kütüphane yerine React Native'in kendi Animated API'si
// kullanılır (useNativeDriver ile UI iş parçacığında çalışır). Sistemde "Hareketi azalt"
// açıksa animasyonlar atlanır.

let reduceMotion = false;
AccessibilityInfo.isReduceMotionEnabled()
  .then((value) => {
    reduceMotion = value;
  })
  .catch(() => undefined);
AccessibilityInfo.addEventListener("reduceMotionChanged", (value) => {
  reduceMotion = value;
});

/** Render sırasında tek seferlik okuma; değişimi izlemek için useReduceMotion */
export function isReduceMotion(): boolean {
  return reduceMotion;
}

export function useReduceMotion(): boolean {
  const [value, setValue] = useState(reduceMotion);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((next) => active && setValue(next))
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setValue);
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  return value;
}

// Dokunsal geri bildirim. Web'de ve desteklenmeyen cihazlarda sessizce hiçbir şey yapmaz.
export const haptic = {
  tap: () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
  },
  select: () => {
    if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => undefined);
  },
  shutter: () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
  },
  success: () => {
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
  },
  error: () => {
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
  },
};

type PressableScaleProps = Omit<PressableProps, "style"> & {
  style?: StyleProp<ViewStyle> | ((state: { pressed: boolean }) => StyleProp<ViewStyle>);
  /** Basılıyken ulaşılacak ölçek (varsayılan 0.97) */
  scaleTo?: number;
  /** Basınca hafif titreşim (varsayılan açık) */
  hapticOnPress?: boolean;
  children: ReactNode;
};

// Basınca hafifçe küçülen, bırakınca yaylanarak geri gelen Pressable.
export function PressableScale({
  style,
  scaleTo = 0.97,
  hapticOnPress = true,
  onPressIn,
  onPressOut,
  onPress,
  disabled,
  children,
  ...rest
}: PressableScaleProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const animateTo = (value: number) => {
    if (reduceMotion) return;
    Animated.spring(scale, {
      toValue: value,
      useNativeDriver: true,
      speed: 40,
      bounciness: value === 1 ? 8 : 0,
    }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        {...rest}
        disabled={disabled}
        onPressIn={(e: GestureResponderEvent) => {
          animateTo(scaleTo);
          onPressIn?.(e);
        }}
        onPressOut={(e: GestureResponderEvent) => {
          animateTo(1);
          onPressOut?.(e);
        }}
        onPress={(e: GestureResponderEvent) => {
          if (hapticOnPress) haptic.tap();
          onPress?.(e);
        }}
        style={style as PressableProps["style"]}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

// İçeriği aşağıdan kayarak ve belirerek getirir. index ile listedeki öğeler sırayla gelir.
export function FadeInUp({
  index = 0,
  children,
  style,
}: {
  index?: number;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const progress = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(1);
      return;
    }
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: 380,
      delay: Math.min(index, 8) * 60,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [index, progress]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

// Sekme içeriği yumuşakça belirir. hidden: başka sekmeye geçildi; içerik o sırada görünmediği için
// beklemeden sıfırlanır ve dönüşte yeniden belirir.
export function TabFade({ focused, hidden, children }: { focused: boolean; hidden: () => boolean; children: ReactNode }) {
  const progress = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const isHidden = useRef(hidden);
  isHidden.current = hidden;

  useEffect(() => {
    if (focused) {
      const anim = Animated.timing(progress, {
        toValue: 1,
        duration: reduceMotion ? 0 : 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      });
      anim.start();
    } else if (isHidden.current() && !reduceMotion) {
      progress.setValue(0);
    }
  }, [focused, progress]);

  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: progress,
        transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}

// Dönen rüzgar gülü: üç kanatlı pervane ve direk. Yenileme ve bekleme göstergesi olarak kullanılır.
export function Windmill({ size = 36, spinning = true, color = colors.green }: { size?: number; spinning?: boolean; color?: string }) {
  const rotation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!spinning || reduceMotion) {
      rotation.stopAnimation();
      return;
    }
    rotation.setValue(0);
    const loop = Animated.loop(
      Animated.timing(rotation, { toValue: 1, duration: 1100, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [spinning, rotation]);

  const blade = size * 0.42;
  const hub = size * 0.12;
  const spin = rotation.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });

  return (
    <View style={{ width: size, height: size * 1.5, alignItems: "center" }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* Direk */}
      <View
        style={{
          position: "absolute",
          top: size / 2,
          width: Math.max(2, size * 0.07),
          height: size,
          borderRadius: 2,
          backgroundColor: color,
          opacity: 0.55,
        }}
      />
      {/* Pervane */}
      <Animated.View style={{ width: size, height: size, transform: [{ rotate: spin }] }}>
        {[0, 120, 240].map((angle) => (
          <View
            key={angle}
            style={{
              position: "absolute",
              left: size / 2 - size * 0.06,
              top: size / 2 - blade,
              width: size * 0.12,
              height: blade,
              borderTopLeftRadius: size * 0.06,
              borderTopRightRadius: size * 0.06,
              backgroundColor: color,
              transform: [{ translateY: blade / 2 }, { rotate: `${angle}deg` }, { translateY: -blade / 2 }],
            }}
          />
        ))}
        <View
          style={{
            position: "absolute",
            left: size / 2 - hub / 2,
            top: size / 2 - hub / 2,
            width: hub,
            height: hub,
            borderRadius: hub,
            backgroundColor: colors.white,
            borderWidth: 2,
            borderColor: color,
          }}
        />
      </Animated.View>
    </View>
  );
}

// Fotoğraf çekilince ekranda beliren kısa beyaz flaş. İlk çizimde ve trigger her değiştiğinde oynar.
export function ShutterFlash({ trigger }: { trigger: unknown }) {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (trigger == null || reduceMotion) return;
    opacity.setValue(0.9);
    Animated.timing(opacity, { toValue: 0, duration: 450, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [trigger, opacity]);

  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.white, opacity }}
    />
  );
}

// Başarı rozeti: yeşil daire yaylanarak büyür, içindeki tik belirir.
export function SuccessBurst({ size = 64, children }: { size?: number; children: ReactNode }) {
  const scale = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) return;
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 12, bounciness: 14 }).start();
  }, [scale]);

  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.green,
        alignItems: "center",
        justifyContent: "center",
        transform: [{ scale }],
      }}
    >
      {children}
    </Animated.View>
  );
}

// Seçilince hafifçe zıplayan sekme ikonu.
export function BounceOnFocus({ focused, children }: { focused: boolean; children: ReactNode }) {
  const scale = useRef(new Animated.Value(1)).current;
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!focused || reduceMotion) return;
    scale.setValue(0.8);
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 14, bounciness: 16 }).start();
  }, [focused, scale]);

  return <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>;
}
