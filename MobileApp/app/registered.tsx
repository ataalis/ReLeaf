import { Redirect } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, KeyboardAvoidingView, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ApiError } from "@/api/client";
import { updateProfile, uploadProfileImage } from "@/api/users";
import { useAuth } from "@/auth/AuthContext";
import { useFinishAuth } from "@/auth/useFinishAuth";
import { pickProfilePhoto } from "@/capture/camera";
import { SHEET_RADIUS, SheetTitle, TextAction } from "@/components/AuthScreen";
import { EmailCodeForm } from "@/components/EmailVerification";
import { FadeImage } from "@/components/FadeImage";
import { haptic, isReduceMotion, Windmill } from "@/components/motion";
import { SaplingScene, useFormSceneLayout } from "@/components/SaplingScene";
import { Card, Field, Icon, Notice, PrimaryButton } from "@/components/ui";
import { colors, radius, space, type } from "@/theme";

const WATER = "#5FB4D6";
// x: sağa sola uzaklık, up: sıçrama yüksekliği
const SPLASHES = [
  { x: 62, up: 70, size: 16 },
  { x: 100, up: 40, size: 12 },
  { x: 26, up: 96, size: 9 },
].flatMap((drop) => [drop, { ...drop, x: -drop.x }]);

// Kayıttan hemen sonra bir kez görünür: fidan sulanır, iki yaprak daha açar, sonra doğrulama kodu ve profil alanları gelir; ikisi de geçilebilir.
export default function RegisteredScreen() {
  const { user } = useAuth();
  const { finish, returns } = useFinishAuth();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const from = useFormSceneLayout();
  const base = height * 0.42;
  const scale = Math.min(1.1, (base - insets.top - space.md) / 236);

  const [motion] = useState(() => {
    const start = isReduceMotion() ? 1 : 0;
    return {
      place: new Animated.Value(start), // kayıt ekranındaki yerinden buraya
      drop: new Animated.Value(0), // 0-1 belirir, 1-2 düşer
      splash: new Animated.Value(0),
      squash: new Animated.Value(0),
      water: new Animated.Value(start),
      grow: new Animated.Value(start),
      sheet: new Animated.Value(start),
    };
  });
  const [step, setStep] = useState<"code" | "verified" | "later">("code");
  const [playing, setPlaying] = useState(() => !isReduceMotion());
  const running = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (isReduceMotion()) return;
    const { place, drop, splash, squash, water, grow, sheet } = motion;
    const to = (value: Animated.Value, toValue: number, duration: number, easing = Easing.out(Easing.cubic)) =>
      Animated.timing(value, { toValue, duration, easing, useNativeDriver: true });

    const falling = Animated.sequence([
      Animated.parallel([to(place, 1, 420), Animated.sequence([Animated.delay(200), to(drop, 1, 260)])]),
      to(drop, 2, 380, Easing.in(Easing.quad)),
    ]);
    const growing = Animated.parallel([
      to(splash, 1, 620),
      Animated.sequence([to(squash, 1, 110), to(squash, 0, 240)]),
      Animated.sequence([Animated.delay(140), to(water, 1, 620, Easing.inOut(Easing.quad))]),
      Animated.sequence([
        Animated.delay(360),
        Animated.spring(grow, { toValue: 1, friction: 6, tension: 60, useNativeDriver: true }),
      ]),
      Animated.sequence([Animated.delay(1150), to(sheet, 1, 380)]),
    ]);

    running.current = falling;
    falling.start(({ finished }) => {
      if (!finished) return;
      haptic.tap();
      running.current = growing;
      growing.start(({ finished: grown }) => grown && setPlaying(false));
    });
    return () => running.current?.stop();
  }, [motion]);

  function skip() {
    running.current?.stop();
    motion.drop.setValue(2);
    motion.splash.setValue(1);
    motion.squash.setValue(0);
    for (const value of [motion.place, motion.water, motion.grow, motion.sheet]) value.setValue(1);
    setPlaying(false);
  }

  if (!user) return <Redirect href="/" />;

  const leafTop = base - 158 * scale;
  return (
    <View style={{ flex: 1, backgroundColor: colors.green }}>
      <SaplingScene
        base={base}
        scale={scale}
        motion={{
          grow: motion.grow,
          water: motion.water,
          squash: motion.squash,
          translateY: motion.place.interpolate({ inputRange: [0, 1], outputRange: [from.base - base, 0] }),
          scale: motion.place.interpolate({ inputRange: [0, 1], outputRange: [from.scale, scale] }),
        }}
      />
      {playing ? <Drop from={insets.top + space.xl} to={leafTop} ground={base} drop={motion.drop} splash={motion.splash} /> : null}

      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: "flex-end", paddingTop: insets.top + space.md }}>
        <Animated.View
          style={{
            flexShrink: 1,
            overflow: "hidden",
            backgroundColor: colors.background,
            borderTopLeftRadius: SHEET_RADIUS,
            borderTopRightRadius: SHEET_RADIUS,
            transform: [{ translateY: motion.sheet.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }],
          }}
        >
          <ScrollView
            style={{ flexGrow: 0 }}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: space.lg, padding: 20, paddingTop: space.xl, paddingBottom: insets.bottom + space.sm }}
          >
            {step === "code" ? (
              <>
                <SheetTitle title="Kayıt başarılı!" subtitle={`${user.email} adresine gönderdiğimiz 6 haneli kodu yaz. Gelmezse spam klasörüne de bak.`} />
                <EmailCodeForm onVerified={() => setStep("verified")} onLater={() => setStep("later")} />
              </>
            ) : (
              <>
                <SheetTitle
                  title={step === "verified" ? "E-postan doğrulandı" : `Hoş geldin ${user.name}`}
                  subtitle={step === "verified" ? "İstersen profilini de tamamla." : "Kodu sonra Profil sayfasında yazabilirsin. İstersen profilini tamamla."}
                />
                <ProfileSteps onDone={finish} doneTitle={returns ? "Devam et" : "Uygulamaya geç"} />
              </>
            )}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>

      {playing ? (
        <Pressable
          onPress={skip}
          accessibilityRole="button"
          accessibilityLabel="Kayıt başarılı. Animasyonu geç"
          style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
        />
      ) : null}
    </View>
  );
}

function Drop({
  from,
  to,
  ground,
  drop,
  splash,
}: {
  from: number;
  to: number;
  ground: number;
  drop: Animated.Value;
  splash: Animated.Value;
}) {
  const { width } = useWindowDimensions();
  const size = 32;
  return (
    <View pointerEvents="none" style={{ position: "absolute", top: 0, left: width / 2, width: 1, height: 1 }}>
      {/* Üç köşesi yuvarlak, döndürülmüş kare damla gibi görünür */}
      <Animated.View
        style={{
          position: "absolute",
          left: -size / 2,
          top: -size / 2,
          width: size,
          height: size,
          opacity: drop.interpolate({ inputRange: [0, 0.3, 1.96, 2], outputRange: [0, 1, 1, 0] }),
          transform: [
            { translateY: drop.interpolate({ inputRange: [0, 1, 2], outputRange: [from, from, to] }) },
            { scale: drop.interpolate({ inputRange: [0, 1, 2], outputRange: [0.2, 1, 1] }) },
            { rotate: "45deg" },
          ],
          backgroundColor: WATER,
          borderRadius: size / 2,
          borderTopLeftRadius: 2,
        }}
      >
        <View style={{ position: "absolute", left: 14, bottom: 5, width: 10, height: 5, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.75)" }} />
      </Animated.View>
      {SPLASHES.map(({ x, up, size: dot }) => (
        <Animated.View
          key={x}
          style={{
            position: "absolute",
            left: -dot / 2,
            top: to - dot / 2,
            width: dot,
            height: dot,
            borderRadius: dot / 2,
            backgroundColor: WATER,
            opacity: splash.interpolate({ inputRange: [0, 0.01, 0.6, 1], outputRange: [0, 1, 0.9, 0] }),
            transform: [
              { translateX: splash.interpolate({ inputRange: [0, 1], outputRange: [0, x] }) },
              { translateY: splash.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -up, 10 - up] }) },
            ],
          }}
        />
      ))}
      <Animated.View
        style={{
          position: "absolute",
          left: -110,
          top: ground - 114,
          width: 220,
          height: 220,
          borderRadius: 110,
          borderWidth: 12,
          borderColor: "#8ED4EE",
          opacity: splash.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.9, 0] }),
          // Basılmış daire elips gibi görünür
          transform: [{ scaleY: 0.1 }, { scale: splash.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }],
        }}
      />
    </View>
  );
}

function ProfileSteps({ onDone, doneTitle }: { onDone: () => void; doneTitle: string }) {
  const { user } = useAuth();
  const [photo, setPhoto] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [city, setCity] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!user) return null;
  const { userId, name, surname, email } = user;

  async function addPhoto() {
    setError(null);
    const result = await pickProfilePhoto();
    if (result.kind === "denied") setError("Profil fotoğrafı seçmek için galeri izni gerekli.");
    if (result.kind === "error") setError("Galeri açılamadı.");
    if (result.kind !== "ok") return;
    setUploading(true);
    try {
      await uploadProfileImage(userId, result.photo.uri);
      setPhoto(result.photo.uri);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Fotoğraf yüklenemedi.");
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    if (!city.trim()) {
      onDone();
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await updateProfile(userId, { name, surname, email, city: city.trim() });
      onDone();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Şehrin kaydedilemedi.");
      setSaving(false);
    }
  }

  return (
    <>
      <Card onPress={uploading ? undefined : addPhoto} style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: radius.pill,
            overflow: "hidden",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.greenTint,
          }}
        >
          {uploading ? (
            <Windmill size={26} />
          ) : photo ? (
            <FadeImage source={{ uri: photo }} style={{ width: 56, height: 56 }} />
          ) : (
            <Icon name="camera" size={22} color={colors.green} />
          )}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[type.heading, { fontSize: 15 }]}>
            {uploading ? "Fotoğraf yükleniyor" : photo ? "Fotoğrafın eklendi" : "Profil fotoğrafı ekle"}
          </Text>
          <Text style={type.caption}>{photo ? "Değiştirmek için dokun" : "Etkinliklerde seni tanısınlar"}</Text>
        </View>
      </Card>
      <Field
        label="Şehrin"
        value={city}
        onChangeText={setCity}
        maxLength={50}
        autoCapitalize="words"
        autoComplete="postal-address-locality"
        placeholder="Örneğin İstanbul"
        returnKeyType="done"
      />
      {error ? <Notice text={error} tone="error" /> : null}
      <View style={{ gap: space.xs }}>
        <PrimaryButton title={saving ? "Kaydediliyor" : doneTitle} onPress={save} disabled={saving || uploading} />
        <TextAction title="Şimdilik geç" onPress={onDone} />
      </View>
    </>
  );
}
