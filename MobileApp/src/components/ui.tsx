import Feather from "@expo/vector-icons/Feather";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { ComponentProps, ReactNode } from "react";
import { useCallback, useState } from "react";
import {
  Pressable,
  RefreshControl,
  RefreshControlProps,
  ScrollView,
  StyleProp,
  Text,
  TextInput,
  View,
  ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, font, radius, space, type } from "@/theme";
import { FadeInUp, haptic, PressableScale, Windmill } from "./motion";

// Feather'da fidan ikonu yok, o yüzden diğer setten alınır
export type IconName = ComponentProps<typeof Feather>["name"] | "sprout";

export function Icon({ name, size = 20, color = colors.text }: { name: IconName; size?: number; color?: string }) {
  if (name === "sprout") {
    return <MaterialCommunityIcons name="sprout-outline" size={size} color={color} />;
  }
  return <Feather name={name} size={size} color={color} />;
}

// Yerel çark gizlenir, yerine RefreshingWindmill gösterilir. Kalan özellikleri (Android'de
// içeriği saran çocuk dahil) kaydırma bileşeni verir, o yüzden olduğu gibi aktarılır.
export function WindmillRefreshControl(props: RefreshControlProps) {
  return (
    <RefreshControl
      {...props}
      tintColor="transparent"
      colors={["transparent"]}
      progressBackgroundColor="transparent"
      style={[props.style, { backgroundColor: "transparent" }]}
    />
  );
}

export function RefreshingWindmill() {
  return (
    <FadeInUp style={{ alignItems: "center", marginBottom: -space.sm }}>
      <Windmill size={32} />
    </FadeInUp>
  );
}

export function AppScreen({
  title,
  subtitle,
  headerRight,
  onRefresh,
  fill,
  children,
}: {
  title: string;
  subtitle?: string;
  headerRight?: ReactNode;
  /** Verilirse ekran aşağı çekilerek yenilenir; yenilenirken dönen bir rüzgar gülü görünür. */
  onRefresh?: () => Promise<unknown> | void;
  /** Sayfa kaymaz, ekranı doldurur; flex: 1 verilen çocuk kalan alanı kaplar. onRefresh ile kullanılmaz. */
  fill?: boolean;
  children: ReactNode;
}) {
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = useCallback(async () => {
    if (!onRefresh) return;
    haptic.select();
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }, [onRefresh]);

  const header = (
    <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
      <View style={{ flex: 1, gap: space.xs }}>
        <Text style={type.display}>{title}</Text>
        {subtitle ? <Text style={type.caption}>{subtitle}</Text> : null}
      </View>
      {headerRight}
    </View>
  );

  // Harita gibi kendi kayan içerik ScrollView içinde olursa Android'de sürükleme bozulur.
  if (fill) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
        <View style={{ flex: 1, padding: space.screen, gap: space.lg }}>
          {header}
          {children}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: space.screen, gap: space.lg, paddingBottom: space.xxl }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? (
            <WindmillRefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          ) : undefined
        }
      >
        {refreshing ? <RefreshingWindmill /> : null}
        {header}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Card({
  children,
  onPress,
  style,
}: {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const base: StyleProp<ViewStyle> = [
    {
      backgroundColor: colors.card,
      borderRadius: radius.lg,
      padding: space.card,
      gap: space.sm,
      borderWidth: 1,
      borderColor: colors.line,
    },
    style,
  ];
  if (!onPress) {
    return <View style={base}>{children}</View>;
  }
  return (
    <PressableScale onPress={onPress} scaleTo={0.98} style={({ pressed }) => [base, pressed ? { opacity: 0.92 } : null]}>
      {children}
    </PressableScale>
  );
}

type NoticeTone = "info" | "error" | "success";

const noticeTones: Record<NoticeTone, { bg: string; fg: string; icon: IconName }> = {
  info: { bg: colors.notice, fg: colors.text, icon: "info" },
  error: { bg: colors.dangerTint, fg: colors.danger, icon: "alert-circle" },
  success: { bg: colors.greenTint, fg: colors.greenSoft, icon: "check-circle" },
};

export function Notice({ text, tone = "info" }: { text: string; tone?: NoticeTone }) {
  const palette = noticeTones[tone];
  return (
    <View
      style={{
        backgroundColor: palette.bg,
        borderRadius: radius.md,
        padding: space.md,
        flexDirection: "row",
        gap: space.sm,
        alignItems: "flex-start",
      }}
    >
      <Icon name={palette.icon} size={18} color={palette.fg} />
      <Text style={{ flex: 1, color: palette.fg, fontFamily: font.regular, fontSize: 14, lineHeight: 20 }}>{text}</Text>
    </View>
  );
}

export function PrimaryButton({
  title,
  onPress,
  disabled,
  icon,
  variant = "primary",
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  icon?: IconName;
  variant?: "primary" | "secondary";
}) {
  const primary = variant === "primary";
  const fg = disabled ? colors.subtle : primary ? colors.white : colors.green;
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => ({
        backgroundColor: disabled ? colors.surface : primary ? (pressed ? colors.greenDark : colors.green) : colors.card,
        borderWidth: 1,
        borderColor: primary || disabled ? "transparent" : colors.lineStrong,
        borderRadius: radius.md,
        paddingVertical: 13,
        paddingHorizontal: space.lg,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: space.sm,
        opacity: pressed && !primary ? 0.8 : 1,
      })}
    >
      {icon ? <Icon name={icon} size={18} color={fg} /> : null}
      <Text style={{ color: fg, fontFamily: font.semibold, fontSize: 15 }}>{title}</Text>
    </PressableScale>
  );
}

/** secureTextEntry verilirse yanında şifreyi gösterme düğmesi olur. */
export function Field({ label, secureTextEntry, ...props }: ComponentProps<typeof TextInput> & { label: string }) {
  const [focused, setFocused] = useState(false);
  const [shown, setShown] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={[type.label, { color: colors.text }]}>{label}</Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          borderWidth: 1,
          borderColor: focused ? colors.green : colors.line,
          borderRadius: radius.md,
          backgroundColor: colors.card,
        }}
      >
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.subtle}
          {...props}
          secureTextEntry={secureTextEntry && !shown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 48,
            paddingHorizontal: space.md,
            fontFamily: font.regular,
            fontSize: 15,
            color: colors.text,
          }}
        />
        {secureTextEntry ? (
          <Pressable
            onPress={() => setShown(!shown)}
            accessibilityRole="button"
            accessibilityLabel={shown ? "Şifreyi gizle" : "Şifreyi göster"}
            style={{ width: 48, height: 48, alignItems: "center", justifyContent: "center" }}
          >
            <Icon name={shown ? "eye-off" : "eye"} size={18} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export const CODE_LENGTH = 6;

/** E-postayla gelen kod; "123 456" gibi yapıştırılsa da yalnızca rakamlar alınır. */
export function CodeField({ value, onChangeText }: { value: string; onChangeText: (code: string) => void }) {
  return (
    <Field
      label={`${CODE_LENGTH} haneli kod`}
      value={value}
      onChangeText={(text) => onChangeText(text.replace(/\D/g, "").slice(0, CODE_LENGTH))}
      keyboardType="number-pad"
      autoComplete="one-time-code"
    />
  );
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: space.sm }}>
      <Text style={type.heading}>{title}</Text>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={{ color: colors.greenSoft, fontFamily: font.semibold, fontSize: 14 }}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// Değer bilinmiyorsa (giriş yok, yükleniyor, hata) "—" gösterilir; uydurma sayı gösterilmez.
export function StatTile({ label, value, icon }: { label: string; value: number | null; icon: IconName }) {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.card,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.line,
        padding: space.md,
        gap: space.sm,
      }}
    >
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: radius.sm,
          backgroundColor: colors.greenTint,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name={icon} size={18} color={colors.green} />
      </View>
      <Text style={{ fontSize: 22, fontFamily: font.bold, color: colors.text }}>{value ?? "—"}</Text>
      <Text style={type.caption} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: IconName;
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <View
      style={{
        alignItems: "center",
        paddingVertical: space.xl,
        paddingHorizontal: space.lg,
        gap: space.sm,
        backgroundColor: colors.card,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.line,
        borderStyle: "dashed",
      }}
    >
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: radius.pill,
          backgroundColor: colors.surface,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name={icon} size={22} color={colors.muted} />
      </View>
      <Text style={[type.heading, { textAlign: "center", fontSize: 15 }]}>{title}</Text>
      {text ? <Text style={[type.caption, { textAlign: "center" }]}>{text}</Text> : null}
      {action ? <View style={{ marginTop: space.sm, alignSelf: "stretch" }}>{action}</View> : null}
    </View>
  );
}

export function LoadingState({ text = "Yükleniyor" }: { text?: string }) {
  return (
    <View style={{ alignItems: "center", paddingVertical: space.xl, gap: space.sm }}>
      <Windmill size={28} />
      <Text style={type.caption}>{text}</Text>
    </View>
  );
}

export function Chip({
  title,
  icon,
  active,
  onPress,
}: {
  title: string;
  icon?: IconName;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      onPress={() => {
        haptic.select();
        onPress();
      }}
      hapticOnPress={false}
      scaleTo={0.94}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ selected: active }}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingVertical: space.sm,
        paddingHorizontal: 14,
        borderRadius: radius.pill,
        backgroundColor: active ? colors.green : colors.card,
        borderWidth: 1,
        borderColor: active ? colors.green : colors.line,
      }}
    >
      {icon ? <Icon name={icon} size={15} color={active ? colors.white : colors.muted} /> : null}
      <Text style={{ color: active ? colors.white : colors.text, fontFamily: font.semibold, fontSize: 14 }}>{title}</Text>
    </PressableScale>
  );
}

export function Badge({ text, tone = "neutral" }: { text: string; tone?: "neutral" | "green" }) {
  return (
    <View
      style={{
        alignSelf: "flex-start",
        paddingVertical: 2,
        paddingHorizontal: space.sm,
        borderRadius: radius.pill,
        backgroundColor: tone === "green" ? colors.greenTint : colors.surface,
      }}
    >
      <Text style={{ fontSize: 12, fontFamily: font.semibold, color: tone === "green" ? colors.greenSoft : colors.muted }}>
        {text}
      </Text>
    </View>
  );
}

export function formatWhen(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" });
}
