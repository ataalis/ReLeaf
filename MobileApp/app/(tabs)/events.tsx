import { Href, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { FlatList, View } from "react-native";
import { ApiError } from "@/api/client";
import { EVENT_PAGE_SIZE, EventPage, EventPeriod, getEventPage, MAX_EVENT_PAGE_SIZE } from "@/api/events";
import { EventCard } from "@/components/EventCard";
import { FadeInUp, haptic } from "@/components/motion";
import {
  AppScreen,
  Chip,
  EmptyState,
  LoadingState,
  Notice,
  PrimaryButton,
  RefreshingWindmill,
  WindmillRefreshControl,
} from "@/components/ui";
import { space } from "@/theme";

// İlk ekrandaki kartlar sırayla belirir; kaydırınca gelenler beklemeden görünür.
const ANIMATED_COUNT = 4;

export default function EventsScreen() {
  const [period, setPeriod] = useState<EventPeriod>("upcoming");

  return (
    <AppScreen title="Etkinlikler" subtitle="Temizlik etkinliklerine göz at ve katıl" fill>
      <View style={{ flexDirection: "row", gap: space.sm }}>
        <Chip title="Yaklaşan" active={period === "upcoming"} onPress={() => setPeriod("upcoming")} />
        <Chip title="Geçmiş" active={period === "past"} onPress={() => setPeriod("past")} />
      </View>
      <EventList key={period} period={period} />
    </AppScreen>
  );
}

function errorText(caught: unknown): string {
  return caught instanceof ApiError ? caught.message : "Etkinlikler alınamadı.";
}

function EventList({ period }: { period: EventPeriod }) {
  const router = useRouter();
  const [page, setPage] = useState<EventPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const pageRef = useRef<EventPage | null>(null);
  const latestRefresh = useRef(0);
  const loadingMore = useRef(false);

  const show = useCallback((next: EventPage) => {
    pageRef.current = next;
    setPage(next);
  }, []);

  // Yüklenmiş kartları yerinde tazeler, böylece detaydan dönünce kaydırma konumu korunur.
  const refresh = useCallback(async () => {
    const current = ++latestRefresh.current;
    setError(null);
    setMoreError(null);
    try {
      const loaded = pageRef.current?.items.length ?? 0;
      const take = Math.min(MAX_EVENT_PAGE_SIZE, Math.max(EVENT_PAGE_SIZE, loaded));
      const fresh = await getEventPage(period, { take });
      if (current !== latestRefresh.current) return;
      const old = pageRef.current;
      const last = fresh.items.at(-1);
      const end = old && last ? old.items.findIndex((item) => item.eventId === last.eventId) : -1;
      const rest = old && fresh.hasMore && end >= 0 ? old.items.slice(end + 1) : [];
      show(old && rest.length > 0 ? { items: [...fresh.items, ...rest], hasMore: old.hasMore } : fresh);
    } catch (caught) {
      if (current === latestRefresh.current) setError(errorText(caught));
    }
  }, [period, show]);

  const loadMore = useCallback(async () => {
    const last = pageRef.current?.items.at(-1);
    if (!last || !pageRef.current?.hasMore || loadingMore.current) return;
    loadingMore.current = true;
    setMoreError(null);
    try {
      const next = await getEventPage(period, { after: last });
      // Bu sırada yenilenen listenin sonu değiştiyse gelen sayfa oraya eklenemez
      const old = pageRef.current;
      if (old.items.at(-1)?.eventId !== last.eventId) return;
      show({ items: [...old.items, ...next.items], hasMore: next.hasMore });
    } catch (caught) {
      setMoreError(errorText(caught));
    } finally {
      loadingMore.current = false;
    }
  }, [period, show]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  async function onPull() {
    haptic.select();
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }

  return (
    <FlatList
      // Liste, sayfa boşluğunu aşıp sekme çubuğuna kadar iner
      style={{ flex: 1, marginBottom: -space.screen }}
      contentContainerStyle={{ gap: space.md, paddingBottom: space.xxl }}
      showsVerticalScrollIndicator={false}
      data={page?.items ?? []}
      keyExtractor={(item) => String(item.eventId)}
      renderItem={({ item, index }) => {
        const card = <EventCard event={item} onPress={() => router.push(`/events/${item.eventId}` as Href)} />;
        return index < ANIMATED_COUNT ? <FadeInUp index={index}>{card}</FadeInUp> : card;
      }}
      initialNumToRender={ANIMATED_COUNT}
      windowSize={7}
      onEndReached={moreError ? undefined : loadMore}
      onEndReachedThreshold={1}
      refreshControl={<WindmillRefreshControl refreshing={refreshing} onRefresh={onPull} />}
      ListHeaderComponent={
        refreshing || error ? (
          <View style={{ gap: space.md }}>
            {refreshing ? <RefreshingWindmill /> : null}
            {error ? <Notice text={error} tone="error" /> : null}
          </View>
        ) : undefined
      }
      ListEmptyComponent={
        page ? (
          <EmptyState
            icon="calendar"
            title={period === "upcoming" ? "Yaklaşan etkinlik yok" : "Geçmiş etkinlik yok"}
            text="Yeni etkinlikler eklendiğinde burada listelenir."
          />
        ) : error ? undefined : (
          <LoadingState text="Etkinlikler yükleniyor" />
        )
      }
      ListFooterComponent={
        moreError ? (
          <View style={{ gap: space.sm }}>
            <Notice text={moreError} tone="error" />
            <PrimaryButton title="Tekrar dene" variant="secondary" onPress={loadMore} />
          </View>
        ) : page?.hasMore ? (
          <LoadingState />
        ) : undefined
      }
    />
  );
}
