import { ReactNode } from "react";
import { Pressable, ScrollView, Text, TextInput, TextInputProps, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, space } from "@/theme";

export function AppScreen({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: space.screen, gap: 12, paddingBottom: 28 }}>
        <Text style={{ fontSize: 28, fontWeight: "700", color: colors.green }}>{title}</Text>
        {subtitle ? <Text style={{ color: colors.muted, fontSize: 15 }}>{subtitle}</Text> : null}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Card({ children }: { children: ReactNode }) {
  return (
    <View
      style={{
        backgroundColor: colors.card,
        borderRadius: 16,
        padding: space.card,
        gap: 8,
        borderWidth: 1,
        borderColor: colors.line,
      }}
    >
      {children}
    </View>
  );
}

export function Notice({ text }: { text: string }) {
  return (
    <View style={{ backgroundColor: colors.notice, borderRadius: 12, padding: 12 }}>
      <Text style={{ color: colors.text, lineHeight: 20 }}>{text}</Text>
    </View>
  );
}

export function PrimaryButton({
  title,
  onPress,
  disabled,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={{
        backgroundColor: disabled ? colors.line : colors.green,
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: "center",
      }}
    >
      <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>{title}</Text>
    </Pressable>
  );
}

export function Field(props: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      {...props}
      style={{
        borderWidth: 1,
        borderColor: colors.line,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 12,
        color: colors.text,
        backgroundColor: colors.card,
      }}
    />
  );
}

export function formatWhen(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" });
}
