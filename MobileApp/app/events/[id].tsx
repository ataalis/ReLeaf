import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Linking, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ApiError } from "@/api/client";
import {
  EventDetail,
  EventPhoto,
  EventSummary,
  getEvent,
  getEventParticipants,
  isUpcoming,
  joinEvent,
  leaveEvent,
  Participant,
} from "@/api/events";
import { useAuth } from "@/auth/AuthContext";
import { Avatar } from "@/components/Avatar";
import { EventGallery, GALLERY_HEIGHT } from "@/components/EventGallery";
import { EventTypeTag } from "@/components/EventTypeTag";
import { JoinCelebration } from "@/components/JoinCelebration";
import { LocationPreview } from "@/components/LocationPreview";
import { haptic } from "@/components/motion";
import { Bone, SkeletonGroup } from "@/components/Skeleton";
import {
  Badge,
  Icon,
  IconName,
  Notice,
  PrimaryButton,
  RefreshingWindmill,
  WindmillRefreshControl,
} from "@/components/ui";
import { getEventPreview } from "@/eventPreview";
import { colors, font, radius, shadow, space, type } from "@/theme";

const BOX_HEIGHT = 212;
/** Düzenleyenin altında yan yana sığan daire sayısı ("+12" dahil) */
const AVATAR_SLOTS = 5;

type Message = { tone: "error" | "success"; text: string };

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const eventId = Number(id);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { status, user } = useAuth();
  const [event, setEvent] = useState<EventDetail | null>(null);
  // Kart bilgileri sayfa açıkken değişmez: katılımcı gibi başka sayfalara gidip dönülebilir
  const [preview] = useState(() => getEventPreview(eventId));
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [error, setError] = useState<string | null>(null);
  // Katılma ve ayrılma sonucu, sabit butonun hemen üstünde gösterilir
  const [message, setMessage] = useState<Message | null>(null);
  const [pending, setPending] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!Number.isFinite(eventId)) {
      setError("Etkinlik numarası geçersiz.");
      return;
    }
    setError(null);
    try {
      const [detail, people] = await Promise.all([getEvent(eventId), getEventParticipants(eventId)]);
      setEvent(detail);
      setParticipants(people);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Etkinlik alınamadı.");
    }
  }, [eventId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function onRefresh() {
    haptic.select();
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function run(action: (id: number) => Promise<{ message: string }>, failure: string, celebrate = false) {
    setMessage(null);
    setPending(true);
    try {
      const result = await action(eventId);
      if (celebrate) {
        haptic.success();
        setCelebrating(true);
      } else {
        setMessage({ tone: "success", text: result.message });
      }
      await load();
    } catch (caught) {
      setMessage({ tone: "error", text: caught instanceof ApiError ? caught.message : failure });
    } finally {
      setPending(false);
    }
  }

  function onJoin() {
    if (status !== "signedIn") {
      // back=1: giriş sonrası bu sayfaya dönülür
      router.push({ pathname: "/login", params: { back: "1" } });
      return;
    }
    run(joinEvent, "Katılım tamamlanamadı.", true);
  }

  function onLeave() {
    Alert.alert("Etkinlikten ayrıl", "Bu etkinliğe katılımın iptal edilecek.", [
      { text: "Vazgeç", style: "cancel" },
      { text: "Ayrıl", style: "destructive", onPress: () => run(leaveEvent, "Ayrılma tamamlanamadı.") },
    ]);
  }

  function showOnMap({ latitude, longitude }: EventDetail) {
    // Detay kapanır, alttaki Harita sekmesi açılır. focus: ikinci kez gelinince de yeniden odaklanır.
    router.dismissTo({
      pathname: "/map",
      params: { latitude: String(latitude), longitude: String(longitude), focus: String(Date.now()) },
    });
  }

  function openDirections({ latitude, longitude }: EventDetail) {
    const destination = `${latitude},${longitude}`;
    const url =
      Platform.OS === "ios"
        ? `https://maps.apple.com/?daddr=${destination}`
        : `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
    Linking.openURL(url).catch(() => setMessage({ tone: "error", text: "Harita uygulaması açılamadı." }));
  }

  // Tam bilgi gelene kadar başlık, tarih ve fotoğraf dokunulan karttan gösterilir
  const head = event ?? preview;
  if (!head) {
    return (
      <View style={{ padding: space.screen, gap: space.lg }}>
        {error ? (
          <>
            <Notice text={error} tone="error" />
            <PrimaryButton title="Tekrar dene" variant="secondary" onPress={load} />
          </>
        ) : (
          <SkeletonGroup label="Etkinlik yükleniyor" style={{ gap: space.lg }}>
            <View style={{ flexDirection: "row", gap: space.md }}>
              <View style={{ flex: 1, gap: space.md }}>
                <Bone width={110} height={20} round={radius.pill} />
                <Bone width="90%" height={24} />
                <Bone width="60%" height={24} />
              </View>
              <Bone width={64} height={82} round={radius.md} />
            </View>
            <Bone height={GALLERY_HEIGHT} round={radius.lg} />
            <BodyBones />
          </SkeletonGroup>
        )}
      </View>
    );
  }

  const upcoming = isUpcoming(head);
  const photos = event ? event.photos : previewPhotos(preview);
  const joined = user != null && participants.some((person) => person.userId === user.userId);
  const canAddPhoto = status === "signedIn" && (joined || user?.userId === event?.createdBy);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{
          padding: space.screen,
          gap: space.lg,
          paddingBottom: space.xl + (upcoming ? 0 : insets.bottom),
        }}
        refreshControl={<WindmillRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {refreshing ? <RefreshingWindmill /> : null}
        {error ? <Notice text={error} tone="error" /> : null}

        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: space.md }}>
          <View style={{ flex: 1, gap: space.sm }}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.xs }}>
              <EventTypeTag eventType={head.eventType} />
              {head.isCompleted ? <Badge text="Tamamlandı" /> : null}
            </View>
            <Text accessibilityRole="header" style={[type.display, { fontSize: 24, lineHeight: 30 }]}>
              {head.title}
            </Text>
          </View>
          <DateBox value={head.eventDate} />
        </View>

        {photos.length > 0 || canAddPhoto ? (
          <View style={{ gap: space.sm }}>
            <EventGallery photos={photos} comparison={event?.comparison ?? null} />
            {canAddPhoto ? (
              <PrimaryButton
                title="Fotoğraf ekle"
                icon="camera"
                variant="secondary"
                onPress={() =>
                  router.push({ pathname: "/events/add-photo", params: { id, started: upcoming ? "0" : "1" } })
                }
              />
            ) : null}
          </View>
        ) : null}

        {event ? (
          <>
            <Text style={type.body}>{event.description}</Text>

            <View style={{ gap: space.sm }}>
              {event.organizationName ? <InfoRow icon="briefcase" text={event.organizationName} /> : null}
              <InfoRow icon="map-pin" text={event.location} />
              <InfoRow icon="clock" text={whenText(event.eventDate, upcoming)} />
            </View>

            <View style={{ flexDirection: "row", gap: space.md }}>
              {/* Kutunun iç boşluğu genişliği bozmasın diye eşit bölen sarmalayıcılar */}
              <View style={{ flex: 1 }}>
                <ParticipantsBox
                  event={event}
                  participants={participants}
                  onPress={() =>
                    router.push({ pathname: "/events/participants", params: { id, createdBy: String(event.createdBy) } })
                  }
                />
              </View>
              <View style={{ flex: 1 }}>
                {/* Haritada yalnızca yaklaşan etkinliklerin pini var */}
                <MapBox event={event} onPress={upcoming ? () => showOnMap(event) : undefined} />
              </View>
            </View>
          </>
        ) : error ? (
          <PrimaryButton title="Tekrar dene" variant="secondary" onPress={load} />
        ) : (
          <SkeletonGroup label="Etkinliğin ayrıntıları yükleniyor" style={{ gap: space.lg }}>
            <BodyBones />
          </SkeletonGroup>
        )}

        {!upcoming && !head.isCompleted ? <Notice text="Etkinliğin başlama saati geçti, katılım kapandı." /> : null}
      </ScrollView>

      {upcoming && (event || !error) ? (
        <View
          style={{
            gap: space.sm,
            padding: space.md,
            paddingHorizontal: space.screen,
            paddingBottom: Math.max(insets.bottom, space.md),
            borderTopWidth: 1,
            borderTopColor: colors.line,
            backgroundColor: colors.card,
          }}
        >
          {message ? <Notice text={message.text} tone={message.tone} /> : null}
          {event ? (
            <View style={{ flexDirection: "row", gap: space.md }}>
              <Pressable
                onPress={() => {
                  haptic.tap();
                  openDirections(event);
                }}
                accessibilityRole="button"
                accessibilityLabel="Yol tarifi al"
                style={({ pressed }) => ({
                  width: 48,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: colors.lineStrong,
                  backgroundColor: colors.card,
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <Icon name="navigation" size={20} color={colors.green} />
              </Pressable>
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  title={pending ? "İşleniyor" : joined ? "Etkinlikten ayrıl" : "Etkinliğe katıl"}
                  variant={joined ? "secondary" : "primary"}
                  onPress={joined ? onLeave : onJoin}
                  disabled={pending}
                />
              </View>
            </View>
          ) : (
            <SkeletonGroup label="Katılım bilgisi yükleniyor" style={{ flexDirection: "row", gap: space.md }}>
              <Bone width={48} height={48} round={radius.md} />
              <View style={{ flex: 1 }}>
                <Bone height={48} round={radius.md} />
              </View>
            </SkeletonGroup>
          )}
        </View>
      ) : null}
      {event && celebrating ? <JoinCelebration event={event} onClose={() => setCelebrating(false)} /> : null}
    </View>
  );
}

function previewPhotos(preview: EventSummary | null): EventPhoto[] {
  return preview?.coverPath ? [{ mediaId: 0, filePath: preview.coverPath, phase: "general" }] : [];
}

// Açıklama, bilgi satırları ve alttaki iki kutunun taslağı
function BodyBones() {
  return (
    <>
      <View style={{ gap: space.sm }}>
        <Bone height={14} />
        <Bone width="94%" height={14} />
        <Bone width="62%" height={14} />
      </View>
      <View style={{ gap: space.md }}>
        <Bone width="70%" height={14} />
        <Bone width="80%" height={14} />
      </View>
      <View style={{ flexDirection: "row", gap: space.md }}>
        <View style={{ flex: 1 }}>
          <Bone height={BOX_HEIGHT} round={radius.lg} />
        </View>
        <View style={{ flex: 1 }}>
          <Bone height={BOX_HEIGHT} round={radius.lg} />
        </View>
      </View>
    </>
  );
}

/** "10 Ocak 2027 Pazar 10:00 · 10 gün kaldı" */
function whenText(value: string, upcoming: boolean): string {
  const date = new Date(value);
  const text = `${date.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", weekday: "long" })}, ${timeText(date)}`;
  if (!upcoming) return text;
  // Saat farkı değil takvim günü: yarın sabahki etkinlik gece bakınca da "yarın"
  const today = new Date();
  const days = Math.round(
    (new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() -
      new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) /
      86_400_000,
  );
  return `${text} · ${days === 0 ? "bugün" : days === 1 ? "yarın" : `${days} gün kaldı`}`;
}

function timeText(date: Date): string {
  return date.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}

// Tarihin tamamı aşağıda yazdığı için ekran okuyucu bu kutuyu atlar.
function DateBox({ value }: { value: string }) {
  const date = new Date(value);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        minWidth: 64,
        padding: space.sm,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.line,
        backgroundColor: colors.card,
        alignItems: "center",
      }}
    >
      <Text style={{ fontSize: 22, lineHeight: 26, fontFamily: font.bold, color: colors.green }}>{date.getDate()}</Text>
      <Text style={[type.label, { fontSize: 11 }]}>
        {date.toLocaleDateString("tr-TR", { month: "short" }).toLocaleUpperCase("tr-TR")}
      </Text>
      <Text style={[type.caption, { fontSize: 12, color: colors.green }]}>{timeText(date)}</Text>
    </View>
  );
}

function InfoRow({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={{ flexDirection: "row", gap: space.sm }}>
      <View style={{ height: 20, justifyContent: "center" }}>
        <Icon name={icon} size={16} color={colors.muted} />
      </View>
      <Text style={[type.body, { flex: 1, fontSize: 14, lineHeight: 20 }]}>{text}</Text>
    </View>
  );
}

function ParticipantsBox({
  event,
  participants,
  onPress,
}: {
  event: EventDetail;
  participants: Participant[];
  onPress: () => void;
}) {
  const creator = participants.find((person) => person.userId === event.createdBy);
  const others = participants.filter((person) => person.userId !== event.createdBy);
  const shown = others.length > AVATAR_SLOTS ? others.slice(0, AVATAR_SLOTS - 1) : others;
  const hidden = others.length - shown.length;
  const size = 32;

  return (
    <Pressable
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={`${participants.length} katılımcı. Düzenleyen ${event.creatorName}. Listeyi aç`}
      style={({ pressed }) => ({
        flexGrow: 1,
        minHeight: BOX_HEIGHT,
        padding: space.md,
        borderRadius: radius.lg,
        backgroundColor: pressed ? colors.greenDark : colors.green,
        alignItems: "center",
        justifyContent: "space-between",
        gap: space.sm,
      })}
    >
      <Text style={{ fontSize: 14, fontFamily: font.semibold, color: colors.white }}>Katılımcılar</Text>
      <Avatar name={event.creatorName} image={creator?.profileImage ?? null} size={68} borderColor={colors.white} />
      <View style={{ alignItems: "center" }}>
        <Text numberOfLines={1} style={{ fontSize: 13, fontFamily: font.semibold, color: colors.white }}>
          {event.creatorName}
        </Text>
        <Text style={{ fontSize: 11, fontFamily: font.regular, color: colors.greenTint }}>Düzenleyen</Text>
      </View>
      {others.length > 0 ? (
        <View style={{ flexDirection: "row" }}>
          {shown.map((person, index) => (
            <View key={person.userId} style={{ marginLeft: index === 0 ? 0 : -8 }}>
              <Avatar
                name={`${person.name} ${person.surname}`}
                image={person.profileImage}
                size={size}
                borderColor={colors.green}
              />
            </View>
          ))}
          {hidden > 0 ? (
            <View
              style={{
                marginLeft: -8,
                minWidth: size,
                height: size,
                paddingHorizontal: 4,
                borderRadius: radius.pill,
                borderWidth: 2,
                borderColor: colors.green,
                backgroundColor: colors.white,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text allowFontScaling={false} style={{ fontSize: 11, fontFamily: font.semibold, color: colors.green }}>
                +{Math.min(hidden, 99)}
              </Text>
            </View>
          ) : null}
        </View>
      ) : (
        <Text
          style={{ minHeight: size, fontSize: 11, fontFamily: font.regular, color: colors.greenTint, textAlign: "center" }}
        >
          Henüz başka katılan yok
        </Text>
      )}
    </Pressable>
  );
}

function MapBox({ event, onPress }: { event: EventDetail; onPress?: () => void }) {
  return (
    <Pressable
      onPress={() => {
        haptic.tap();
        onPress?.();
      }}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : "image"}
      accessibilityLabel={onPress ? "Haritada gör" : "Etkinliğin konumu"}
      style={({ pressed }) => ({
        flexGrow: 1,
        minHeight: BOX_HEIGHT,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.lineStrong,
        overflow: "hidden",
        opacity: pressed ? 0.9 : 1,
      })}
    >
      <LocationPreview
        latitude={event.latitude}
        longitude={event.longitude}
        style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
      />
      {onPress ? (
        <View
          style={{
            position: "absolute",
            left: space.sm,
            right: space.sm,
            bottom: space.sm,
            paddingVertical: space.sm,
            borderRadius: radius.sm,
            backgroundColor: colors.card,
            boxShadow: shadow.raised,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
          }}
        >
          <Icon name="map" size={14} color={colors.green} />
          <Text style={{ fontSize: 13, fontFamily: font.semibold, color: colors.green }}>Haritada gör</Text>
        </View>
      ) : null}
    </Pressable>
  );
}
