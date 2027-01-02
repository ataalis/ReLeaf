import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Image, Linking, Pressable, ScrollView, Text, View } from "react-native";
import { ApiError } from "@/api/client";
import { addEventPhoto, PhotoPhase } from "@/api/events";
import { CameraResult, capturePhoto, pickPhoto } from "@/capture/camera";
import { haptic } from "@/components/motion";
import { Icon, Notice, PrimaryButton } from "@/components/ui";
import { UploadProgress } from "@/components/UploadProgress";
import { colors, font, radius, space, type } from "@/theme";

const PHASES: { value: PhotoPhase; label: string; hint: string }[] = [
  { value: "before", label: "Önce", hint: "Temizlikten önce alanın durumu." },
  { value: "after", label: "Sonra", hint: "Etkinlik bittikten sonra alanın son hali." },
  { value: "general", label: "Genel", hint: "Ekip, çalışma anları ve diğer fotoğraflar." },
];

export default function AddPhotoScreen() {
  const router = useRouter();
  // started: etkinlik başladı ya da tamamlandı, "Sonra" fotoğrafı eklenebilir (sunucu da denetler)
  const { id, started } = useLocalSearchParams<{ id: string; started?: string }>();
  const afterAllowed = started === "1";
  const [phase, setPhase] = useState<PhotoPhase>(afterAllowed ? "after" : "before");
  const [uri, setUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState(false);
  const [busy, setBusy] = useState(false);
  /** Gönderim sürerken gönderilen oran */
  const [sentRatio, setSentRatio] = useState<number | null>(null);

  async function choose(open: () => Promise<CameraResult>) {
    setBusy(true);
    setError(null);
    setSettings(false);
    const result = await open();
    setBusy(false);
    if (result.kind === "ok") {
      setUri(result.photo.uri);
    } else if (result.kind === "denied") {
      setError("Fotoğraf çekmek için kamera izni gerekli.");
      setSettings(!result.canAskAgain);
    } else if (result.kind === "error") {
      setError("Fotoğraf alınamadı. Lütfen tekrar dene.");
    }
  }

  async function send() {
    if (!uri) return;
    setBusy(true);
    setSentRatio(0);
    setError(null);
    try {
      await addEventPhoto(Number(id), uri, phase, setSentRatio);
      haptic.success();
      // Detay sayfası öne gelince yeni fotoğrafla yenilenir
      router.back();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Fotoğraf yüklenemedi.");
      setSentRatio(null);
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: space.screen, gap: space.lg, paddingBottom: space.xxl }}>
      <View style={{ gap: space.sm }}>
        <Text style={type.heading}>Fotoğraf türü</Text>
        <View accessibilityRole="radiogroup" style={{ flexDirection: "row", gap: space.sm }}>
          {PHASES.map(({ value, label }) => {
            const selected = phase === value;
            const disabled = busy || (value === "after" && !afterAllowed);
            return (
              <Pressable
                key={value}
                onPress={() => {
                  haptic.select();
                  setPhase(value);
                }}
                disabled={disabled}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected, disabled }}
                style={{
                  flex: 1,
                  alignItems: "center",
                  paddingVertical: space.md,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: selected ? colors.green : colors.line,
                  backgroundColor: selected ? colors.greenTint : disabled ? colors.surface : colors.card,
                }}
              >
                <Text style={{ fontSize: 15, fontFamily: font.semibold, color: disabled ? colors.subtle : colors.text }}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={type.caption}>
          {PHASES.find(({ value }) => value === phase)?.hint}
          {afterAllowed ? "" : " Sonra fotoğrafları etkinlik başladıktan sonra eklenebilir."} Eklediğin fotoğrafı herkes görebilir.
        </Text>
      </View>

      {uri ? (
        <Image
          source={{ uri }}
          resizeMode="cover"
          style={{ width: "100%", aspectRatio: 4 / 3, borderRadius: radius.lg, backgroundColor: colors.surface }}
        />
      ) : (
        <View
          style={{
            aspectRatio: 4 / 3,
            borderRadius: radius.lg,
            borderWidth: 1,
            borderStyle: "dashed",
            borderColor: colors.lineStrong,
            backgroundColor: colors.card,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name="image" size={36} color={colors.subtle} />
        </View>
      )}

      {error ? <Notice text={error} tone="error" /> : null}
      {settings ? (
        <PrimaryButton title="Ayarları aç" variant="secondary" icon="settings" onPress={() => Linking.openSettings()} />
      ) : null}

      {sentRatio != null ? (
        <UploadProgress ratio={sentRatio} />
      ) : uri ? (
        <PrimaryButton title="Fotoğrafı ekle" icon="upload-cloud" onPress={send} disabled={busy} />
      ) : null}
      <PrimaryButton
        title={uri ? "Yeniden çek" : "Fotoğraf çek"}
        icon="camera"
        variant={uri ? "secondary" : "primary"}
        onPress={() => choose(capturePhoto)}
        disabled={busy}
      />
      <PrimaryButton title="Galeriden seç" icon="image" variant="secondary" onPress={() => choose(pickPhoto)} disabled={busy} />
    </ScrollView>
  );
}
