import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, BackHandler, Image, Linking, Pressable, Text, View } from "react-native";
import { ApiError } from "@/api/client";
import { getReportableEvents, ReleafEvent } from "@/api/events";
import { useAuth } from "@/auth/AuthContext";
import { capturePhoto, recoverPendingPhoto, CapturedPhoto } from "@/capture/camera";
import { registerCaptureLeaveGuard } from "@/capture/leaveGuard";
import { getCurrentLocation, LocationFix } from "@/capture/location";
import { submitReport } from "@/capture/report";
import { haptic, PressableScale, ShutterFlash, SuccessBurst } from "@/components/motion";
import { AppScreen, Card, Icon, IconName, Notice, PrimaryButton } from "@/components/ui";
import { colors, radius, space, type } from "@/theme";

type LocationState =
  | { status: "locating" }
  | { status: "ok"; fix: LocationFix }
  | { status: "denied"; canAskAgain: boolean }
  | { status: "unavailable" };

// Fotoğraf ve konumu tek nesnede tutulur: bir fotoğrafın konumu başka bir fotoğrafa karışamaz.
type Draft = CapturedPhoto & { id: number; location: LocationState };

type Feedback = { tone: "error" | "success" | "info"; text: string; settings?: boolean };

export default function CaptureScreen() {
  const router = useRouter();
  const { status } = useAuth();
  const { launch } = useLocalSearchParams<{ launch?: string }>();

  const [draft, setDraft] = useState<Draft | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [pending, setPending] = useState(false);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [events, setEvents] = useState<ReleafEvent[]>([]);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [eventId, setEventId] = useState<number | null>(null);

  const draftRef = useRef<Draft | null>(null);
  const nextId = useRef(1);
  const submitting = useRef(false);
  const cameraOpen = useRef(false);
  const lastLaunch = useRef<string | undefined>(undefined);
  const mounted = useRef(true);

  draftRef.current = draft;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const locate = useCallback(async (draftId: number) => {
    setDraft((current) => (current && current.id === draftId ? { ...current, location: { status: "locating" } } : current));
    const result = await getCurrentLocation();
    if (!mounted.current) {
      return;
    }
    const location: LocationState =
      result.kind === "ok"
        ? { status: "ok", fix: result.fix }
        : result.kind === "denied"
          ? { status: "denied", canAskAgain: result.canAskAgain }
          : { status: "unavailable" };
    // Geç gelen yanıt yalnızca hâlâ aynı fotoğraf seçiliyse uygulanır.
    setDraft((current) => (current && current.id === draftId ? { ...current, location } : current));
  }, []);

  const startDraft = useCallback(
    (photo: CapturedPhoto) => {
      const id = nextId.current++;
      setDraft({ ...photo, id, location: { status: "locating" } });
      setFeedback(null);
      locate(id);
    },
    [locate],
  );

  const takePhoto = useCallback(async () => {
    if (cameraOpen.current || submitting.current) {
      return;
    }
    cameraOpen.current = true;
    setCameraBusy(true);
    try {
      const result = await capturePhoto();
      if (!mounted.current) {
        return;
      }
      if (result.kind === "ok") {
        haptic.shutter();
        startDraft(result.photo);
      } else if (result.kind === "denied") {
        setFeedback({
          tone: "error",
          text: result.canAskAgain
            ? "Fotoğraf çekmek için kamera izni gerekli."
            : "Kamera izni kapalı. Ayarlardan ReLeaf için kamera iznini açabilirsin.",
          settings: !result.canAskAgain,
        });
      } else if (result.kind === "error") {
        setFeedback({ tone: "error", text: "Kamera açılamadı. Lütfen tekrar dene." });
      }
      // İptal edilirse mevcut fotoğraf (varsa) olduğu gibi kalır.
    } finally {
      cameraOpen.current = false;
      if (mounted.current) {
        setCameraBusy(false);
      }
    }
  }, [startDraft]);

  // Android kamera sırasında uygulamayı kapattıysa çekilen fotoğrafı geri al.
  useEffect(() => {
    recoverPendingPhoto().then((photo) => {
      if (photo && mounted.current && !draftRef.current) {
        startDraft(photo);
      }
    });
  }, [startDraft]);

  // Çekim sekmesine basıldığında (veya "Kirlilik bildir" ile gelindiğinde) fotoğraf yoksa kamera açılır.
  useEffect(() => {
    if (!launch || launch === lastLaunch.current) {
      return;
    }
    lastLaunch.current = launch;
    if (!draftRef.current) {
      takePhoto();
    }
  }, [launch, takePhoto]);

  const clearDraft = useCallback(() => {
    setDraft(null);
    setEventId(null);
    setFeedback(null);
  }, []);

  const confirmDelete = useCallback(() => {
    Alert.alert("Fotoğraf silinsin mi?", "Fotoğraf ve konum bilgisi bu cihazdan kaldırılır.", [
      { text: "Vazgeç", style: "cancel" },
      { text: "Sil", style: "destructive", onPress: clearDraft },
    ]);
  }, [clearDraft]);

  // Gönderilmemiş fotoğrafla ayrılırken onay iste (sekme değişimi ve Android geri tuşu).
  useFocusEffect(
    useCallback(() => {
      const guard = (proceed: () => void): boolean => {
        if (!draftRef.current || submitting.current) {
          return false;
        }
        Alert.alert("Gönderilmemiş fotoğraf", "Bu fotoğraf henüz gönderilmedi. Ne yapmak istersin?", [
          { text: "Kal", style: "cancel" },
          { text: "Taslağı sakla", onPress: proceed },
          {
            text: "Sil",
            style: "destructive",
            onPress: () => {
              clearDraft();
              proceed();
            },
          },
        ]);
        return true;
      };
      const unregister = registerCaptureLeaveGuard(guard);
      const back = BackHandler.addEventListener("hardwareBackPress", () => guard(() => router.navigate("/")));
      return () => {
        unregister();
        back.remove();
      };
    }, [clearDraft, router]),
  );

  async function loadEvents() {
    setEventsError(null);
    try {
      setEvents(await getReportableEvents());
    } catch (caught) {
      setEventsError(caught instanceof ApiError ? caught.message : "Etkinlikler alınamadı.");
    }
  }

  async function submit() {
    const current = draftRef.current;
    if (!current || submitting.current || current.location.status !== "ok") {
      return;
    }
    if (status !== "signedIn") {
      goToLogin();
      return;
    }
    submitting.current = true;
    setPending(true);
    setFeedback(null);
    try {
      const result = await submitReport({
        uri: current.uri,
        capturedAt: current.capturedAt,
        location: current.location.fix,
        eventId,
      });
      if (!mounted.current) {
        return;
      }
      if (result.kind === "ok") {
        haptic.success();
        setDraft(null);
        setEventId(null);
        setFeedback({ tone: "success", text: `Rapor gönderildi. Analiz durumu: ${result.observation.analysisStatus}` });
      } else if (result.kind === "network") {
        haptic.error();
        setFeedback({
          tone: "error",
          text: "Sunucuya ulaşılamadı, rapor gönderilmedi. Fotoğraf cihazında duruyor; bağlantı sağlanınca tekrar gönderebilirsin.",
        });
      } else if (result.kind === "rejected") {
        haptic.error();
        setFeedback({ tone: "error", text: `Rapor gönderilmedi: ${result.message}` });
      }
      // "auth": oturum düşer, aşağıdaki tek giriş uyarısı gösterilir; fotoğraf korunur.
    } finally {
      submitting.current = false;
      if (mounted.current) {
        setPending(false);
      }
    }
  }

  function goToLogin() {
    // back=1: giriş sonrası bu ekrana dönülür, fotoğraf kaybolmaz.
    router.push({ pathname: "/login", params: { back: "1" } });
  }

  const signedIn = status === "signedIn";

  return (
    <AppScreen title="Kirlilik bildir" subtitle={draft ? "Fotoğrafı kontrol et ve raporu gönder" : "Fotoğraf çek, konum otomatik eklenir"}>
      {feedback?.tone === "success" && !draft ? <SentCelebration /> : null}
      {feedback ? (
        <View style={{ gap: space.sm }}>
          <Notice text={feedback.text} tone={feedback.tone} />
          {feedback.settings ? <PrimaryButton title="Ayarları aç" variant="secondary" icon="settings-outline" onPress={() => Linking.openSettings()} /> : null}
        </View>
      ) : null}

      {!draft ? (
        <EmptyCapture busy={cameraBusy} onPress={takePhoto} />
      ) : (
        <>
          <PhotoPreview key={draft.id} uri={draft.uri} onDelete={confirmDelete} disabled={pending} />
          <LocationStatus location={draft.location} onRetry={() => locate(draft.id)} disabled={pending} />

          <EventPicker
            events={events}
            error={eventsError}
            selectedId={eventId}
            onLoad={loadEvents}
            onSelect={(id) => setEventId((current) => (current === id ? null : id))}
          />

          {!signedIn ? (
            <Card style={{ gap: space.md }}>
              <View style={{ flexDirection: "row", gap: space.sm, alignItems: "center" }}>
                <Icon name="lock-closed-outline" size={18} color={colors.muted} />
                <Text style={[type.body, { flex: 1 }]}>Raporu göndermek için giriş yapman gerekiyor. Fotoğrafın korunur.</Text>
              </View>
              <PrimaryButton title="Giriş yap" icon="log-in-outline" onPress={goToLogin} />
            </Card>
          ) : (
            <View style={{ gap: space.sm }}>
              <PrimaryButton
                title={pending ? "Gönderiliyor" : "Raporu gönder"}
                icon="cloud-upload-outline"
                onPress={submit}
                disabled={pending || draft.location.status !== "ok"}
              />
              {pending ? <ActivityIndicator color={colors.green} /> : null}
              {draft.location.status !== "ok" && draft.location.status !== "locating" ? (
                <Text style={[type.caption, { textAlign: "center" }]}>
                  Rapor konum olmadan gönderilemez. Konumu tekrar dene.
                </Text>
              ) : null}
            </View>
          )}

          <PrimaryButton
            title="Yeniden çek"
            icon="camera-reverse-outline"
            variant="secondary"
            onPress={takePhoto}
            disabled={pending || cameraBusy}
          />
        </>
      )}
    </AppScreen>
  );
}

// Rapor gönderilince yaylanarak beliren tik ve kısa teşekkür
function SentCelebration() {
  return (
    <View style={{ alignItems: "center", gap: space.sm, paddingVertical: space.md }}>
      <SuccessBurst size={72}>
        <Icon name="checkmark" size={40} color={colors.white} />
      </SuccessBurst>
      <Text style={type.title}>Teşekkürler!</Text>
    </View>
  );
}

function EmptyCapture({ busy, onPress }: { busy: boolean; onPress: () => void }) {
  return (
    <PressableScale
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel="Fotoğraf çek"
      style={({ pressed }) => ({
        height: 320,
        borderRadius: radius.xl,
        backgroundColor: pressed ? colors.greenTint : colors.card,
        borderWidth: 1,
        borderColor: colors.line,
        borderStyle: "dashed",
        alignItems: "center",
        justifyContent: "center",
        gap: space.md,
        padding: space.xl,
      })}
    >
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: radius.pill,
          backgroundColor: colors.green,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {busy ? <ActivityIndicator color={colors.white} /> : <Icon name="camera" size={32} color={colors.white} />}
      </View>
      <Text style={type.title}>Fotoğraf çek</Text>
      <Text style={[type.caption, { textAlign: "center" }]}>
        Kirliliği net gösteren bir fotoğraf çek. Konum, fotoğraf çekildikten sonra otomatik alınır.
      </Text>
    </PressableScale>
  );
}

function PhotoPreview({ uri, onDelete, disabled }: { uri: string; onDelete: () => void; disabled: boolean }) {
  return (
    <View style={{ borderRadius: radius.xl, overflow: "hidden", backgroundColor: colors.surface }}>
      <Image source={{ uri }} style={{ width: "100%", aspectRatio: 3 / 4 }} resizeMode="cover" />
      {/* Yeni fotoğraf gelince deklanşör flaşı (bileşen her fotoğrafta yeniden kurulur) */}
      <ShutterFlash trigger={uri} />
      <Pressable
        onPress={onDelete}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel="Fotoğrafı sil"
        hitSlop={8}
        style={({ pressed }) => ({
          position: "absolute",
          top: space.md,
          right: space.md,
          width: 44,
          height: 44,
          borderRadius: radius.pill,
          backgroundColor: pressed ? colors.dangerTint : colors.white,
          alignItems: "center",
          justifyContent: "center",
          opacity: disabled ? 0.5 : 1,
        })}
      >
        <Icon name="trash-outline" size={22} color={colors.danger} />
      </Pressable>
    </View>
  );
}

const locationView: Record<LocationState["status"], { icon: IconName; color: string; title: string }> = {
  locating: { icon: "locate-outline", color: colors.muted, title: "Konum alınıyor" },
  ok: { icon: "checkmark-circle", color: colors.green, title: "Konum alındı" },
  denied: { icon: "ban-outline", color: colors.danger, title: "Konum izni verilmedi" },
  unavailable: { icon: "alert-circle-outline", color: colors.noticeText, title: "Konum alınamadı" },
};

function LocationStatus({
  location,
  onRetry,
  disabled,
}: {
  location: LocationState;
  onRetry: () => void;
  disabled: boolean;
}) {
  const view = locationView[location.status];
  const permanentlyDenied = location.status === "denied" && !location.canAskAgain;

  return (
    <Card style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
      {location.status === "locating" ? (
        <ActivityIndicator color={colors.green} />
      ) : (
        <Icon name={view.icon} size={22} color={view.color} />
      )}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type.body, { fontWeight: "600" }]}>{view.title}</Text>
        {location.status === "ok" ? (
          <Text style={type.caption}>
            {location.fix.latitude.toFixed(5)}, {location.fix.longitude.toFixed(5)}
            {location.fix.accuracy != null ? ` · ±${Math.round(location.fix.accuracy)} m` : ""}
          </Text>
        ) : location.status === "denied" ? (
          <Text style={type.caption}>
            {permanentlyDenied ? "İzni ayarlardan açabilirsin." : "Konum olmadan rapor gönderilemez."}
          </Text>
        ) : location.status === "unavailable" ? (
          <Text style={type.caption}>Konum servisi kapalı olabilir veya sinyal zayıf.</Text>
        ) : null}
      </View>
      {location.status !== "locating" && location.status !== "ok" ? (
        <Pressable
          onPress={permanentlyDenied ? () => Linking.openSettings() : onRetry}
          disabled={disabled}
          hitSlop={8}
          accessibilityRole="button"
        >
          <Text style={{ color: colors.green, fontWeight: "600" }}>{permanentlyDenied ? "Ayarlar" : "Tekrar dene"}</Text>
        </Pressable>
      ) : null}
    </Card>
  );
}

function EventPicker({
  events,
  error,
  selectedId,
  onLoad,
  onSelect,
}: {
  events: ReleafEvent[];
  error: string | null;
  selectedId: number | null;
  onLoad: () => void;
  onSelect: (id: number) => void;
}) {
  return (
    <Card style={{ gap: space.md }}>
      <Text style={type.heading}>Etkinlik (isteğe bağlı)</Text>
      {error ? <Notice text={error} tone="error" /> : null}
      {events.length === 0 ? (
        <PrimaryButton title="Yaklaşan etkinlikleri listele" icon="calendar-outline" variant="secondary" onPress={onLoad} />
      ) : null}
      {events.map((item) => {
        const selected = selectedId === item.eventId;
        return (
          <Pressable
            key={item.eventId}
            onPress={() => onSelect(item.eventId)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: space.sm,
              padding: space.md,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: selected ? colors.green : colors.line,
              backgroundColor: selected ? colors.greenTint : colors.card,
            }}
          >
            <Icon name={selected ? "radio-button-on" : "radio-button-off"} size={18} color={selected ? colors.green : colors.subtle} />
            <View style={{ flex: 1 }}>
              <Text style={[type.body, { fontWeight: "600" }]}>{item.title}</Text>
              <Text style={type.caption}>{selected ? "Bu gözleme bağlanacak" : "Seçmek için dokun"}</Text>
            </View>
          </Pressable>
        );
      })}
    </Card>
  );
}
