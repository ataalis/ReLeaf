import { useRouter } from "expo-router";
import { ReactNode, useEffect, useRef, useState } from "react";
import { Animated, Easing, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { isReduceMotion } from "@/components/motion";
import { SaplingScene, useFormSceneLayout } from "@/components/SaplingScene";
import { Icon } from "@/components/ui";
import { colors, font, radius, shadow, space, type } from "@/theme";

export const SHEET_RADIUS = 28;

// Kayıt, giriş ve şifre ekranlarının ortak düzeni: üstte fidan, altta form. Klavye açılınca form yukarı uzar.
export function AuthScreen({
  title,
  subtitle,
  onBack,
  leaving,
  onLeft,
  children,
}: {
  title: string;
  subtitle: string;
  /** Verilmezse önceki ekrana dönülür */
  onBack?: () => void;
  /** Kayıt tamamlandı: form aşağı kayar, bitince onLeft çağrılır */
  leaving?: boolean;
  onLeft?: () => void;
  children: ReactNode;
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { base, scale, sheetTop } = useFormSceneLayout();
  const [typing, setTyping] = useState(false);
  const slide = useRef(new Animated.Value(0)).current;
  const left = useRef(onLeft);
  left.current = onLeft;

  useEffect(() => {
    const ios = Platform.OS === "ios";
    const show = Keyboard.addListener(ios ? "keyboardWillShow" : "keyboardDidShow", (event) => {
      Keyboard.scheduleLayoutAnimation(event);
      setTyping(true);
    });
    const hide = Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", (event) => {
      Keyboard.scheduleLayoutAnimation(event);
      setTyping(false);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  useEffect(() => {
    if (!leaving) return;
    Animated.timing(slide, { toValue: height, duration: isReduceMotion() ? 0 : 320, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() =>
      left.current?.(),
    );
  }, [height, leaving, slide]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.green }}>
      <SaplingScene base={base} scale={scale} />
      <KeyboardAvoidingView
        enabled={Platform.OS === "android"}
        behavior="padding"
        style={{ flex: 1, paddingTop: typing ? insets.top + 60 : sheetTop }}
      >
        <Animated.View
          style={{
            flex: 1,
            overflow: "hidden",
            backgroundColor: colors.background,
            borderTopLeftRadius: SHEET_RADIUS,
            borderTopRightRadius: SHEET_RADIUS,
            transform: [{ translateY: slide }],
          }}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            contentContainerStyle={{ gap: space.lg, padding: 20, paddingTop: space.xl, paddingBottom: insets.bottom + space.xl }}
          >
            <SheetTitle title={title} subtitle={subtitle} />
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
      {leaving ? null : (
        <Pressable
          onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace("/")))}
          accessibilityRole="button"
          accessibilityLabel="Geri"
          style={{
            position: "absolute",
            top: insets.top + space.sm,
            left: space.screen,
            width: 44,
            height: 44,
            borderRadius: radius.pill,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.card,
            boxShadow: shadow.raised,
          }}
        >
          <Icon name="arrow-left" size={20} color={colors.green} />
        </Pressable>
      )}
    </View>
  );
}

export function SheetTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <View style={{ gap: space.xs }}>
      <Text accessibilityRole="header" style={[type.display, { fontSize: 25, lineHeight: 31, textAlign: "center" }]}>
        {title}
      </Text>
      <Text style={[type.body, { color: colors.muted, textAlign: "center" }]}>{subtitle}</Text>
    </View>
  );
}

/** Yazı düğmesi; lead: önündeki açıklama ("Hesabın var mı?"). onDark: toprağın üstünde */
export function TextAction({ lead, title, onPress, onDark }: { lead?: string; title: string; onPress: () => void; onDark?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({ minHeight: 44, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.7 : 1 })}
    >
      <Text style={[type.body, { textAlign: "center", color: onDark ? "#CFE3D6" : colors.muted }]}>
        {lead ? `${lead} ` : ""}
        <Text style={{ fontFamily: font.semibold, color: onDark ? colors.white : colors.green }}>{title}</Text>
      </Text>
    </Pressable>
  );
}
