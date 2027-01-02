import { Href, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Pressable, useWindowDimensions, View } from "react-native";
import { ApiError } from "@/api/client";
import { EventFilters, EventPeriod, NO_FILTERS } from "@/api/eventFilters";
import { EVENT_PAGE_SIZE, EventPage, getEventPage, MAX_EVENT_PAGE_SIZE } from "@/api/events";
import { EventCard, EventCardSkeleton, EventGridCard, EventGridCardSkeleton } from "@/components/EventCard";
import { ActiveFilters, countFilters, EventFilterSheet, FilterButton } from "@/components/EventFilters";
import { FadeInUp, haptic } from "@/components/motion";
import { SkeletonGroup } from "@/components/Skeleton";
import {
  AppScreen,
  Chip,
  EmptyState,
  Icon,
  IconName,
  LoadingState,
  Notice,
  PrimaryButton,
  RefreshingWindmill,
  WindmillRefreshControl,
} from "@/components/ui";
import { keepEventPreview } from "@/eventPreview";
import { EventsLayout, loadEventsLayout, saveEventsLayout } from "@/preferences";
import { colors, radius, space } from "@/theme";

// İlk ekrandaki kartlar sırayla belirir; kaydırınca gelenler beklemeden görünür.
const ANIMATED_COUNT = 6;
const SKELETON_COUNT = 6;

export default function EventsScreen() {
  const [period, setPeriod] = useState<EventPeriod>("upcoming");
  const [layout, setLayout] = useState<EventsLayout>("list");
  // Bilerek kaydedilmez: unutulan bir filtre sonraki açılışta etkinlik yokmuş gibi gösterirdi
  const [filters, setFilters] = useState<EventFilters>(NO_FILTERS);
  const [filtering, setFiltering] = useState(false);

  useEffect(() => {
    loadEventsLayout().then(setLayout);
  }, []);

  function changeLayout(next: EventsLayout) {
    setLayout(next);
    saveEventsLayout(next);
  }

  function changePeriod(next: EventPeriod) {
    setPeriod(next);
    // Geçmişte hafta sonu seçeneği yok
    if (next === "past" && filters.date === "weekend") setFilters({ ...filters, date: "all" });
  }

  return (
    <AppScreen
      title="Etkinlikler"
      subtitle="Temizlik etkinliklerine göz at ve katıl"
      headerRight={<LayoutPicker value={layout} onChange={changeLayout} />}
      fill
    >
      <View style={{ gap: space.md }}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}>
          <Chip title="Yaklaşan" active={period === "upcoming"} onPress={() => changePeriod("upcoming")} />
          <Chip title="Geçmiş" active={period === "past"} onPress={() => changePeriod("past")} />
          <View style={{ marginLeft: "auto" }}>
            <FilterButton count={countFilters(filters)} onPress={() => setFiltering(true)} />
          </View>
        </View>
        <ActiveFilters period={period} filters={filters} onChange={setFilters} />
      </View>
      <EventList
        // Liste ya da filtre değişince baştan kurulur; öncekinin geciken yanıtı yenisine karışmaz
        key={JSON.stringify([period, filters])}
        period={period}
        filters={filters}
        layout={layout}
        onClearFilters={() => setFilters(NO_FILTERS)}
      />
      {filtering ? (
        <EventFilterSheet
          period={period}
          initial={filters}
          onApply={(next) => {
            setFilters(next);
            setFiltering(false);
          }}
          onClose={() => setFiltering(false)}
        />
      ) : null}
    </AppScreen>
  );
}

const LAYOUTS: { value: EventsLayout; icon: IconName; label: string }[] = [
  { value: "list", icon: "list", label: "Liste görünümü" },
  { value: "grid", icon: "grid", label: "İki sütun görünümü" },
];

function LayoutPicker({ value, onChange }: { value: EventsLayout; onChange: (value: EventsLayout) => void }) {
  return (
    <View
      accessibilityRole="radiogroup"
      style={{
        flexDirection: "row",
        padding: 2,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.line,
        backgroundColor: colors.card,
      }}
    >
      {LAYOUTS.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => {
              haptic.select();
              onChange(option.value);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={option.label}
            style={{
              width: 44,
              height: 40,
              borderRadius: 10,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: selected ? colors.green : "transparent",
            }}
          >
            <Icon name={option.icon} size={18} color={selected ? colors.white : colors.muted} />
          </Pressable>
        );
      })}
    </View>
  );
}

function errorText(caught: unknown): string {
  return caught instanceof ApiError ? caught.message : "Etkinlikler alınamadı.";
}

function EventList({
  period,
  filters,
  layout,
  onClearFilters,
}: {
  period: EventPeriod;
  filters: EventFilters;
  layout: EventsLayout;
  onClearFilters: () => void;
}) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const grid = layout === "grid";
  // Sabit genişlik: tek kalan son kart satırı kaplamasın
  const cellStyle = grid ? { width: (width - 2 * space.screen - space.md) / 2 } : undefined;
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
      const fresh = await getEventPage(period, { take, filters });
      if (current !== latestRefresh.current) return;
      const old = pageRef.current;
      const last = fresh.items.at(-1);
      const end = old && last ? old.items.findIndex((item) => item.eventId === last.eventId) : -1;
      const rest = old && fresh.hasMore && end >= 0 ? old.items.slice(end + 1) : [];
      show(old && rest.length > 0 ? { items: [...fresh.items, ...rest], hasMore: old.hasMore } : fresh);
    } catch (caught) {
      if (current === latestRefresh.current) setError(errorText(caught));
    }
  }, [period, filters, show]);

  const loadMore = useCallback(async () => {
    const last = pageRef.current?.items.at(-1);
    if (!last || !pageRef.current?.hasMore || loadingMore.current) return;
    loadingMore.current = true;
    setMoreError(null);
    try {
      const next = await getEventPage(period, { after: last, filters });
      // Bu sırada yenilenen listenin sonu değiştiyse gelen sayfa oraya eklenemez
      const old = pageRef.current;
      if (old.items.at(-1)?.eventId !== last.eventId) return;
      show({ items: [...old.items, ...next.items], hasMore: next.hasMore });
    } catch (caught) {
      setMoreError(errorText(caught));
    } finally {
      loadingMore.current = false;
    }
  }, [period, filters, show]);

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
      // Sütun sayısı açıkken değişemez; key değişince yalnızca liste yeniden kurulur, veriler kalır
      key={layout}
      numColumns={grid ? 2 : 1}
      columnWrapperStyle={grid ? { gap: space.md } : undefined}
      // Liste, sayfa boşluğunu aşıp sekme çubuğuna kadar iner
      style={{ flex: 1, marginBottom: -space.screen }}
      contentContainerStyle={{ gap: space.md, paddingBottom: space.xxl }}
      showsVerticalScrollIndicator={false}
      data={page?.items ?? []}
      keyExtractor={(item) => String(item.eventId)}
      renderItem={({ item, index }) => {
        const open = () => {
          keepEventPreview(item);
          router.push(`/events/${item.eventId}` as Href);
        };
        const card = grid ? <EventGridCard event={item} onPress={open} /> : <EventCard event={item} onPress={open} />;
        return index < ANIMATED_COUNT ? (
          <FadeInUp index={index} style={cellStyle}>
            {card}
          </FadeInUp>
        ) : (
          <View style={cellStyle}>{card}</View>
        );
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
        page && countFilters(filters) > 0 ? (
          <EmptyState
            icon="sliders"
            title="Filtrelere uyan etkinlik yok"
            text="Daha geniş bir tarih ya da uzaklık seçmeyi deneyebilirsin."
            action={<PrimaryButton title="Filtreleri temizle" variant="secondary" onPress={onClearFilters} />}
          />
        ) : page ? (
          <EmptyState
            icon="calendar"
            title={period === "upcoming" ? "Yaklaşan etkinlik yok" : "Geçmiş etkinlik yok"}
            text="Yeni etkinlikler eklendiğinde burada listelenir."
          />
        ) : error ? undefined : (
          <SkeletonGroup
            label="Etkinlikler yükleniyor"
            style={{ flexDirection: grid ? "row" : "column", flexWrap: grid ? "wrap" : "nowrap", gap: space.md }}
          >
            {Array.from({ length: SKELETON_COUNT }, (_, index) => (
              <View key={index} style={cellStyle}>
                {grid ? <EventGridCardSkeleton /> : <EventCardSkeleton />}
              </View>
            ))}
          </SkeletonGroup>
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
