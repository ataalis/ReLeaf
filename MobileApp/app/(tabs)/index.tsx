import { Href, useFocusEffect, useIsFocused, useRouter } from "expo-router";
import { ReactNode, useCallback, useState } from "react";
import { ScrollView, StatusBar, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ApiError } from "@/api/client";
import {
  EventComparison,
  EventSummary,
  getEventPage,
  getLatestComparison,
  getUserEvents,
  isUpcoming,
} from "@/api/events";
import { getMyObservations } from "@/api/observations";
import { getUserPoints } from "@/api/users";
import { useAuth } from "@/auth/AuthContext";
import { BeforeAfterSlider } from "@/components/BeforeAfterSlider";
import { EventCard, EventGridCard, EventGridCardSkeleton, FeaturedEventCard } from "@/components/EventCard";
import { greeting, hasDarkSky, HomeScene, SCENE_OVERLAP, sceneHeight } from "@/components/HomeScene";
import { PressableScale } from "@/components/motion";
import { Bone, SkeletonGroup } from "@/components/Skeleton";
import {
  Card,
  EmptyState,
  Icon,
  Notice,
  PrimaryButton,
  RefreshingWindmill,
  SectionHeader,
  WindmillRefreshControl,
} from "@/components/ui";
import { keepEventPreview } from "@/eventPreview";
import { colors, font, radius, shadow, space, type } from "@/theme";

const PREVIEW_COUNT = 7;
// Sunucudaki etkinlik puanı (EventService, DEFAULT_EVENT_POINTS): her tamamlanan etkinlik bir ağaç
const POINTS_PER_TREE = 100;
// Giriş yapmayanın manzarası boş kalmasın
const GUEST_TREES = 5;

type Personal = { userId: number; joined: EventSummary[]; reportCount: number; points: number };

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const focused = useIsFocused();
  const { status, user } = useAuth();
  const [now, setNow] = useState(() => new Date());
  const [upcoming, setUpcoming] = useState<EventSummary[] | null>(null);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [comparison, setComparison] = useState<EventComparison | null>(null);
  const [loaded, setLoaded] = useState<Personal | null>(null);
  const [personalError, setPersonalError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [pastScene, setPastScene] = useState(false);

  const userId = status === "signedIn" ? user?.userId : undefined;
  // Hesap değişirse önceki kullanıcının bilgileri gösterilmez
  const personal = loaded && loaded.userId === userId ? loaded : null;

  const load = useCallback(async () => {
    setNow(new Date());
    const loadEvents = async () => {
      try {
        setUpcoming((await getEventPage("upcoming", { take: PREVIEW_COUNT })).items);
        setEventsError(null);
      } catch (caught) {
        setEventsError(caught instanceof ApiError ? caught.message : "Etkinlikler alınamadı.");
      }
    };
    const loadPersonal = async () => {
      if (userId === undefined) {
        setPersonalError(null);
        return;
      }
      try {
        const [observations, joined, points] = await Promise.all([
          getMyObservations(),
          getUserEvents(userId),
          getUserPoints(userId),
        ]);
        setLoaded({ userId, joined, reportCount: observations.length, points });
        setPersonalError(null);
      } catch (caught) {
        setPersonalError(caught instanceof ApiError ? caught.message : "Katkı bilgileri alınamadı.");
      }
    };
    // Karşılaştırma süs niteliğinde: alınamazsa bölüm görünmez, hata gösterilmez
    const loadComparison = () => getLatestComparison().then(setComparison, () => undefined);
    await Promise.all([loadEvents(), loadPersonal(), loadComparison()]);
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      if (status !== "loading") load();
    }, [load, status]),
  );

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const openEvent = (event: EventSummary) => {
    keepEventPreview(event);
    router.push(`/events/${event.eventId}` as Href);
  };
  const openEvents = () => router.push("/events");

  const nextJoined = personal?.joined
    .filter(isUpcoming)
    .sort((a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime())[0];
  const nearest = upcoming?.[0];
  const trees = personal ? Math.floor(personal.points / POINTS_PER_TREE) : 0;
  const waiting = userId !== undefined && !personal && !personalError;

  let highlight: ReactNode;
  let highlighted: EventSummary | undefined;
  if (waiting || (!upcoming && !eventsError)) {
    highlight = <HomeSkeleton withCards={!upcoming} />;
  } else if (nextJoined) {
    highlighted = nextJoined;
    highlight = (
      <>
        <SectionHeader title="Sıradaki etkinliğin" />
        <FeaturedEventCard event={nextJoined} onPress={() => openEvent(nextJoined)} />
      </>
    );
  } else if (personal) {
    highlighted = nearest;
    highlight = (
      <JoinInvite
        joinedCount={personal.joined.length}
        nearest={nearest}
        onOpen={openEvent}
        onExplore={openEvents}
      />
    );
  } else if (nearest) {
    highlighted = nearest;
    highlight = (
      <>
        <SectionHeader title="En yakın tarihli etkinlik" />
        <FeaturedEventCard event={nearest} onPress={() => openEvent(nearest)} />
      </>
    );
  } else if (!eventsError) {
    highlight = <EmptyState icon="calendar" title="Yaklaşan etkinlik yok" text="Yenisi eklendiğinde burada görünür." />;
  }
  const others = (upcoming ?? []).filter((event) => event.eventId !== highlighted?.eventId);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {focused ? <StatusBar barStyle={hasDarkSky(now) && !pastScene ? "light-content" : "dark-content"} /> : null}
      <ScrollView
        contentContainerStyle={{ paddingBottom: space.xxl }}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={({ nativeEvent }) => setPastScene(nativeEvent.contentOffset.y > sceneHeight(width) - SCENE_OVERLAP)}
        refreshControl={<WindmillRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <HomeScene
          now={now}
          title={user && userId !== undefined ? `${greeting(now)}, ${user.name}` : greeting(now)}
          text={sceneText(personal ? trees : null)}
          trees={userId === undefined ? GUEST_TREES : trees}
          active={focused && !pastScene}
        />
        <View style={{ marginTop: -SCENE_OVERLAP, paddingHorizontal: space.screen, gap: space.lg }}>
          <ReportAction onPress={() => router.push({ pathname: "/capture", params: { launch: String(Date.now()) } })} />
          {refreshing ? <RefreshingWindmill /> : null}
          {eventsError ? <Notice text={eventsError} tone="error" /> : null}
          {personalError ? <Notice text={personalError} tone="error" /> : null}
          {highlight}

          {comparison ? (
            <>
              <SectionHeader title="Birlikte değiştirdik" />
              <Comparison comparison={comparison} onPress={() => router.push(`/events/${comparison.eventId}` as Href)} />
            </>
          ) : null}

          {others.length > 0 ? (
            <>
              <SectionHeader title="Yaklaşan etkinlikler" actionLabel="Tümü" onAction={openEvents} />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                // Kartlar ekranın kenarına kadar kayar
                style={{ marginHorizontal: -space.screen }}
                contentContainerStyle={{ gap: space.md, paddingHorizontal: space.screen }}
              >
                {others.map((event) => (
                  <View key={event.eventId} style={{ width: 176 }}>
                    <EventGridCard event={event} onPress={() => openEvent(event)} />
                  </View>
                ))}
              </ScrollView>
            </>
          ) : null}

          {personal ? (
            <FooterRow
              text={contributionText(personal.reportCount, personal.joined.length)}
              onPress={() => router.push("/profile")}
            />
          ) : status === "signedOut" ? (
            <FooterRow text="Giriş yap, katkılarınla kendi ormanını büyüt." onPress={() => router.push({ pathname: "/login", params: { back: "1" } })} />
          ) : null}
        </View>
      </ScrollView>
      {/* Manzara geçilince içerik saatin ve pil simgesinin altından görünmesin */}
      {pastScene ? (
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: insets.top, backgroundColor: colors.background }} />
      ) : null}
    </View>
  );
}

// withCards: yaklaşan etkinlikler geldiyse kendi kartları zaten görünür
function HomeSkeleton({ withCards }: { withCards: boolean }) {
  return (
    <SkeletonGroup style={{ gap: space.lg, paddingTop: space.sm }}>
      <Bone width={170} height={18} />
      <Bone height={200} round={radius.lg} />
      {withCards ? (
        <>
          <Bone width={150} height={18} />
          <View style={{ flexDirection: "row", gap: space.md }}>
            {[0, 1, 2].map((index) => (
              <View key={index} style={{ width: 176 }}>
                <EventGridCardSkeleton />
              </View>
            ))}
          </View>
        </>
      ) : null}
    </SkeletonGroup>
  );
}

function sceneText(trees: number | null): string {
  if (trees === null) return "Temiz bir çevre için buradayız.";
  if (trees === 0) return "Tamamladığın her etkinlik bu manzaraya bir ağaç diker.";
  return `Ormanında ${trees} ağaç var. Her etkinlikle büyüyor.`;
}

function contributionText(reports: number, events: number): string {
  if (reports > 0 && events > 0) return `${reports} kirlilik bildirdin, ${events} etkinliğe katıldın.`;
  if (reports > 0) return `${reports} kirlilik bildirdin. Teşekkürler!`;
  if (events > 0) return `${events} etkinliğe katıldın. Teşekkürler!`;
  return "Katkıların burada birikecek.";
}

function ReportAction({ onPress }: { onPress: () => void }) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({
        backgroundColor: pressed ? colors.surface : colors.card,
        borderRadius: radius.lg,
        boxShadow: shadow.overlay,
        padding: space.card,
        flexDirection: "row",
        alignItems: "center",
        gap: space.md,
      })}
    >
      <IconCircle icon="camera" />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={type.heading}>Kirlilik bildir</Text>
        <Text style={type.caption}>Fotoğraf çek, haritada görünsün</Text>
      </View>
      <Icon name="arrow-right" size={20} color={colors.green} />
    </PressableScale>
  );
}

function IconCircle({ icon }: { icon: "camera" | "sprout" }) {
  return (
    <View
      style={{
        width: 46,
        height: 46,
        borderRadius: radius.pill,
        backgroundColor: colors.green,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon name={icon} size={22} color={colors.white} />
    </View>
  );
}

// Katılacağı etkinlik olmayan kullanıcıyı en yakın etkinliğe davet eder
function JoinInvite({
  joinedCount,
  nearest,
  onOpen,
  onExplore,
}: {
  joinedCount: number;
  nearest: EventSummary | undefined;
  onOpen: (event: EventSummary) => void;
  onExplore: () => void;
}) {
  const first = joinedCount === 0;
  const text = !nearest
    ? "Şu an yaklaşan etkinlik yok. Bu arada gördüğün kirliliği bildirerek çevrene katkı sağlayabilirsin."
    : first
      ? "Birkaç saatlik emek bir sahili, bir parkı değiştirir. İlk etkinliğini tamamla, ormanına ilk ağacın dikilsin."
      : `Şimdiye kadar ${joinedCount} etkinliğe katıldın. Ormanını büyütmek için yenisine ne dersin?`;
  return (
    <View
      style={{
        marginTop: space.sm,
        padding: space.lg,
        gap: space.lg,
        borderRadius: radius.lg,
        backgroundColor: colors.greenTint,
      }}
    >
      <View style={{ flexDirection: "row", gap: space.md }}>
        <IconCircle icon="sprout" />
        <View style={{ flex: 1, gap: space.xs }}>
          <Text style={[type.heading, { color: colors.green, fontSize: 18 }]}>
            {first ? "İlk adımını birlikte atalım" : "Sıradaki iyiliğin hangisi olsun?"}
          </Text>
          <Text style={[type.body, { fontSize: 14, lineHeight: 20 }]}>{text}</Text>
        </View>
      </View>
      {nearest ? (
        <>
          <View style={{ gap: space.sm }}>
            <Text style={type.label}>En yakın tarihli etkinlik</Text>
            <EventCard event={nearest} onPress={() => onOpen(nearest)} />
          </View>
          <PrimaryButton title="Etkinlikleri keşfet" onPress={onExplore} />
        </>
      ) : null}
    </View>
  );
}

function Comparison({ comparison, onPress }: { comparison: EventComparison; onPress: () => void }) {
  return (
    <Card style={{ padding: space.sm }}>
      <BeforeAfterSlider before={comparison.beforePath} after={comparison.afterPath} height={200} />
      <PressableScale
        onPress={onPress}
        scaleTo={0.98}
        accessibilityRole="button"
        style={{ flexDirection: "row", alignItems: "center", gap: space.sm, minHeight: 48, paddingHorizontal: 6 }}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[type.heading, { fontSize: 15 }]} numberOfLines={1}>
            {comparison.title}
          </Text>
          {comparison.participantCount > 0 ? (
            <Text style={type.caption}>{comparison.participantCount} gönüllü katıldı</Text>
          ) : null}
        </View>
        <Icon name="chevron-right" size={18} color={colors.muted} />
      </PressableScale>
    </Card>
  );
}

function FooterRow({ text, onPress }: { text: string; onPress: () => void }) {
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.98}
      accessibilityRole="button"
      style={{
        marginTop: space.sm,
        padding: space.card,
        flexDirection: "row",
        alignItems: "center",
        gap: space.md,
        borderRadius: radius.lg,
        backgroundColor: colors.greenTint,
      }}
    >
      <Icon name="sprout" size={24} color={colors.green} />
      <Text style={{ flex: 1, color: colors.green, fontFamily: font.semibold, fontSize: 14, lineHeight: 20 }}>{text}</Text>
      <Icon name="chevron-right" size={18} color={colors.green} />
    </PressableScale>
  );
}
