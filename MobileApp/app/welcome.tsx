import { useRouter } from "expo-router";
import { useState } from "react";
import { Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/auth/AuthContext";
import { SHEET_RADIUS, TextAction } from "@/components/AuthScreen";
import { FadeInUp } from "@/components/motion";
import { SaplingScene } from "@/components/SaplingScene";
import { Icon, PrimaryButton } from "@/components/ui";
import { colors, space, type } from "@/theme";

const GUEST_CAN = ["Etkinliklere ve ayrıntılarına göz atma", "Haritada etkinlikleri görme, yol tarifi alma"];
const NEEDS_ACCOUNT = [
  "Etkinliğe katılma ve fotoğraf ekleme",
  "Kirlilik bildirme ve kirlilik haritasını görme",
  "Puan, rozet ve kendi ormanını büyütme",
];

// İlk açılışta ve çıkıştan sonra görünür.
export default function WelcomeScreen() {
  const router = useRouter();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { enterAsGuest } = useAuth();
  const [asking, setAsking] = useState(false);

  return (
    <View style={{ flex: 1, backgroundColor: colors.green }}>
      <SaplingScene seedling base={height * 0.54} scale={Math.min(1.1, height / 740)} />
      <View style={{ paddingTop: insets.top + space.xxl, alignItems: "center", gap: space.xs }}>
        <Text accessibilityRole="header" style={[type.display, { fontSize: 42, lineHeight: 50, letterSpacing: -1 }]}>
          ReLeaf
        </Text>
        <Text style={[type.body, { fontSize: 16, color: colors.green }]}>Çevren için birlikte</Text>
      </View>
      <View style={{ flex: 1, justifyContent: "flex-end", paddingHorizontal: 20, paddingBottom: insets.bottom + space.md }}>
        <PrimaryButton title="E-posta ile kayıt ol" icon="mail" variant="secondary" onPress={() => router.push("/register")} />
        <View style={{ height: space.sm }} />
        <TextAction onDark lead="Hesabın var mı?" title="Giriş yap" onPress={() => router.push("/login")} />
        <TextAction onDark title="Giriş yapmadan devam et" onPress={() => setAsking(true)} />
      </View>

      <Modal
        visible={asking}
        transparent
        animationType="fade"
        onRequestClose={() => setAsking(false)}
        statusBarTranslucent
        navigationBarTranslucent
      >
        <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: colors.scrim }}>
          <Pressable
            onPress={() => setAsking(false)}
            accessibilityRole="button"
            accessibilityLabel="Kapat"
            style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
          />
          <FadeInUp
            style={{
              maxHeight: height - insets.top - space.xxl,
              backgroundColor: colors.card,
              borderTopLeftRadius: SHEET_RADIUS,
              borderTopRightRadius: SHEET_RADIUS,
            }}
          >
            <ScrollView
              style={{ flexGrow: 0 }}
              contentContainerStyle={{ gap: space.lg, padding: 20, paddingTop: space.xl, paddingBottom: insets.bottom + space.md }}
            >
              <Text accessibilityRole="header" style={[type.title, { color: colors.green, textAlign: "center" }]}>
                Misafir olarak devam et
              </Text>
              <Features title="Yapabileceklerin" items={GUEST_CAN} allowed />
              <View style={{ height: 1, backgroundColor: colors.line }} />
              <Features title="Hesap gerektirenler" items={NEEDS_ACCOUNT} />
              <View style={{ gap: space.xs }}>
                <PrimaryButton
                  title="Ücretsiz hesap oluştur"
                  onPress={() => {
                    setAsking(false);
                    router.push("/register");
                  }}
                />
                <TextAction
                  title="Misafir olarak devam et"
                  onPress={() => {
                    setAsking(false);
                    enterAsGuest();
                    router.replace("/");
                  }}
                />
              </View>
            </ScrollView>
          </FadeInUp>
        </View>
      </Modal>
    </View>
  );
}

function Features({ title, items, allowed }: { title: string; items: string[]; allowed?: boolean }) {
  return (
    <View style={{ gap: 10 }}>
      <Text style={[type.heading, { fontSize: 15 }]}>{title}</Text>
      {items.map((item) => (
        <View key={item} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Icon name={allowed ? "check" : "lock"} size={17} color={allowed ? colors.greenSoft : colors.subtle} />
          <Text style={[type.body, { flex: 1, color: allowed ? colors.text : colors.muted }]}>{item}</Text>
        </View>
      ))}
    </View>
  );
}
