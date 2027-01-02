import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, BackHandler, Image, Linking, Pressable, Text, View } from "react-native";
import { ApiError } from "@/api/client";
import { getReportableEvents, ReleafEvent } from "@/api/events";
import { Observation, observationStatusLabel, WASTE_AMOUNT_LABEL, WasteAmount } from "@/api/observations";
import { useAuth } from "@/auth/AuthContext";
import { capturePhoto, recoverPendingPhoto, CapturedPhoto } from "@/capture/camera";
import { registerCaptureLeaveGuard } from "@/capture/leaveGuard";
import { getCurrentLocation, LocationFix } from "@/capture/location";
import { submitReport } from "@/capture/report";
import { haptic, PressableScale, ShutterFlash, SuccessBurst, Windmill } from "@/components/motion";
import { LocationPreview } from "@/components/LocationPreview";
import { AppScreen, Card, Icon, IconName, Notice, PrimaryButton } from "@/components/ui";
import { UploadProgress } from "@/components/UploadProgress";
import { colors, font, radius, space, type } from "@/theme";

type LocationState =
  | { status: "locating" }
  | { status: "ok"; fix: LocationFix }
  | { status: "denied"; canAskAgain: boolean }
  | { status: "unavailable" };

// Fotoğraf ve konumu tek nesnede tutulur: bir fotoğrafın konumu başka bir fotoğrafa karışamaz.
type Draft = CapturedPhoto & { id: number; location: LocationState; wasteAmount: WasteAmount | null };

type Feedback = { tone: "error" | "success" | "info"; text: string; settings?: boolean; sent?: Observation };

export default function CaptureScreen() {
  const router = useRouter();
  const { status } = useAuth();
  const { launch } = useLocalSearchParams<{ launch?: string }>();

  const [draft, setDraft] = useState<Draft | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [pending, setPending] = useState(false);
  const [sentRatio, setSentRatio] = useState(0);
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
      setDraft({ ...photo, id, location: { status: "locating" }, wasteAmount: null });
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
    if (!current || submitting.current || current.location.status !== "ok" || !current.wasteAmount) {
      return;
    }
    if (status !== "signedIn") {
      goToLogin();
      return;
    }
    submitting.current = true;
    setPending(true);
    setSentRatio(0);
    setFeedback(null);
    try {
      const result = await submitReport({
        uri: current.uri,
        capturedAt: current.capturedAt,
        location: current.location.fix,
        eventId,
        wasteAmount: current.wasteAmount,
        onProgress: setSentRatio,
      });
      if (!mounted.current) {
        return;
      }
      if (result.kind === "ok") {
        haptic.success();
        setDraft(null);
        setEventId(null);
        setFeedback({
          tone: "success",
          text: `Rapor gönderildi. ${observationStatusLabel(result.observation.analysisStatus)}.`,
          sent: result.observation,
        });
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

  function showOnMap({ latitude, longitude }: Observation) {
    setFeedback(null);
    // focus: aynı konuma ikinci kez gidilince de harita yeniden odaklansın
    router.navigate({
      pathname: "/map",
      params: { latitude: String(latitude), longitude: String(longitude), focus: String(Date.now()) },
    });
  }

  const signedIn = status === "signedIn";

  return (
    <AppScreen title="Kirlilik bildir" subtitle={draft ? "Fotoğrafı kontrol et ve raporu gönder" : "Fotoğraf çek, konum otomatik eklenir"}>
      {feedback?.tone === "success" && !draft ? <SentCelebration /> : null}
      {feedback ? (
        <View style={{ gap: space.sm }}>
          <Notice text={feedback.text} tone={feedback.tone} />
          {feedback.settings ? <PrimaryButton title="Ayarları aç" variant="secondary" icon="settings" onPress={() => Linking.openSettings()} /> : null}
          {feedback.sent ? <PrimaryButton title="Haritada gör" icon="map" onPress={() => showOnMap(feedback.sent!)} /> : null}
        </View>
      ) : null}

      {!draft ? (
        <EmptyCapture busy={cameraBusy} onPress={takePhoto} />
      ) : (
        <>
          <PhotoPreview key={draft.id} uri={draft.uri} onDelete={confirmDelete} disabled={pending} />
          <AmountPicker
            value={draft.wasteAmount}
            onChange={(wasteAmount) => setDraft((current) => (current ? { ...current, wasteAmount } : current))}
            disabled={pending}
          />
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
                <Icon name="lock" size={18} color={colors.muted} />
                <Text style={[type.body, { flex: 1 }]}>Raporu göndermek için giriş yapman gerekiyor. Fotoğrafın korunur.</Text>
              </View>
              <PrimaryButton title="Giriş yap" icon="log-in" onPress={goToLogin} />
            </Card>
          ) : (
            <View style={{ gap: space.sm }}>
              {pending ? (
                <UploadProgress ratio={sentRatio} />
              ) : (
                <PrimaryButton
                  title="Raporu gönder"
                  icon="upload-cloud"
                  onPress={submit}
                  disabled={draft.location.status !== "ok" || !draft.wasteAmount}
                />
              )}
              {draft.location.status !== "ok" && draft.location.status !== "locating" ? (
                <Text style={[type.caption, { textAlign: "center" }]}>
                  Rapor konum olmadan gönderilemez. Konumu tekrar dene.
                </Text>
              ) : !draft.wasteAmount ? (
                <Text style={[type.caption, { textAlign: "center" }]}>Göndermek için kirlilik miktarını seç.</Text>
              ) : null}
            </View>
          )}

          <PrimaryButton
            title="Yeniden çek"
            icon="refresh-cw"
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
        <Icon name="check" size={40} color={colors.white} />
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
        {busy ? <Windmill size={28} color={colors.white} /> : <Icon name="camera" size={32} color={colors.white} />}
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
        <Icon name="trash-2" size={22} color={colors.danger} />
      </Pressable>
    </View>
  );
}

const amounts: { value: WasteAmount; hint: string }[] = [
  { value: 1, hint: "Birkaç parça" },
  { value: 2, hint: "Bir poşet kadar" },
  { value: 3, hint: "Yığın halinde" },
];

function AmountPicker({
  value,
  onChange,
  disabled,
}: {
  value: WasteAmount | null;
  onChange: (value: WasteAmount) => void;
  disabled: boolean;
}) {
  return (
    <Card style={{ gap: space.md }}>
      <Text style={type.heading}>Ne kadar kirli?</Text>
      <View accessibilityRole="radiogroup" style={{ flexDirection: "row", gap: space.sm }}>
        {amounts.map((option) => {
          const selected = value === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => {
                haptic.select();
                onChange(option.value);
              }}
              disabled={disabled}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected, disabled }}
              accessibilityLabel={`${WASTE_AMOUNT_LABEL[option.value]}, ${option.hint}`}
              style={{
                flex: 1,
                alignItems: "center",
                gap: space.xs,
                paddingVertical: space.md,
                paddingHorizontal: space.xs,
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: selected ? colors.green : colors.line,
                backgroundColor: selected ? colors.greenTint : colors.card,
              }}
            >
              <Icon name={selected ? "check-circle" : "circle"} size={18} color={selected ? colors.green : colors.subtle} />
              <Text style={[type.body, { fontFamily: font.semibold }]}>{WASTE_AMOUNT_LABEL[option.value]}</Text>
              <Text style={[type.caption, { fontSize: 12, textAlign: "center" }]}>{option.hint}</Text>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}

const locationView: Record<LocationState["status"], { icon: IconName; color: string; title: string }> = {
  locating: { icon: "crosshair", color: colors.muted, title: "Konum alınıyor" },
  ok: { icon: "check-circle", color: colors.green, title: "Konum alındı" },
  denied: { icon: "slash", color: colors.danger, title: "Konum izni verilmedi" },
  unavailable: { icon: "alert-circle", color: colors.warning, title: "Konum alınamadı" },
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
    <Card style={{ gap: space.md }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
        {location.status === "locating" ? (
          <Windmill size={18} />
        ) : (
          <Icon name={view.icon} size={22} color={view.color} />
        )}
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[type.body, { fontFamily: font.semibold }]}>{view.title}</Text>
          {location.status === "ok" ? (
            location.fix.accuracy != null ? (
              <Text style={type.caption}>Yaklaşık {Math.max(Math.round(location.fix.accuracy), 1)} m hassasiyetle</Text>
            ) : null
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
            <Text style={{ color: colors.greenSoft, fontFamily: font.semibold }}>{permanentlyDenied ? "Ayarlar" : "Tekrar dene"}</Text>
          </Pressable>
        ) : null}
      </View>
      {location.status === "ok" ? (
        <LocationPreview latitude={location.fix.latitude} longitude={location.fix.longitude} />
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
        <PrimaryButton title="Yaklaşan etkinlikleri listele" icon="calendar" variant="secondary" onPress={onLoad} />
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
            <Icon name={selected ? "check-circle" : "circle"} size={18} color={selected ? colors.green : colors.subtle} />
            <View style={{ flex: 1 }}>
              <Text style={[type.body, { fontFamily: font.semibold }]}>{item.title}</Text>
              <Text style={type.caption}>{selected ? "Bu gözleme bağlanacak" : "Seçmek için dokun"}</Text>
            </View>
          </Pressable>
        );
      })}
    </Card>
  );
}
