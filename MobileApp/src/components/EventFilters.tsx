import { ReactNode, useEffect, useRef, useState } from "react";
import { Linking, Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DateFilter, EventFilters, EventPeriod, NO_FILTERS } from "@/api/eventFilters";
import { getEventCount } from "@/api/events";
import { getCurrentLocation, LocationFix } from "@/capture/location";
import { EVENT_TYPE_KEYS, eventTypeLook } from "@/components/EventTypeTag";
import { FadeInUp, haptic, PressableScale } from "@/components/motion";
import { Chip, Icon, Notice, PrimaryButton } from "@/components/ui";
import { colors, font, radius, space, type } from "@/theme";

const DATES: Record<EventPeriod, { value: DateFilter; label: string }[]> = {
  upcoming: [
    { value: "all", label: "Tümü" },
    { value: "weekend", label: "Hafta sonu" },
    { value: "week", label: "7 gün" },
    { value: "month", label: "30 gün" },
  ],
  past: [
    { value: "all", label: "Tümü" },
    { value: "week", label: "Son 7 gün" },
    { value: "month", label: "Son 30 gün" },
  ],
};

const DISTANCES_KM = [10, 25, 50];

export function countFilters({ types, date, near }: EventFilters): number {
  return types.length + (date === "all" ? 0 : 1) + (near ? 1 : 0);
}

export function FilterButton({ count, onPress }: { count: number; onPress: () => void }) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `Filtrele, ${count} filtre seçili` : "Filtrele"}
      hitSlop={4}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingVertical: space.sm,
        paddingHorizontal: 14,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: count > 0 ? colors.green : colors.line,
        backgroundColor: count > 0 ? colors.greenTint : colors.card,
      }}
    >
      <Icon name="sliders" size={15} color={colors.green} />
      <Text style={{ color: colors.green, fontFamily: font.semibold, fontSize: 14 }}>Filtrele</Text>
      {count > 0 ? (
        <View
          style={{
            minWidth: 18,
            paddingHorizontal: 5,
            borderRadius: radius.pill,
            backgroundColor: colors.green,
            alignItems: "center",
          }}
        >
          <Text style={{ color: colors.white, fontFamily: font.semibold, fontSize: 12, lineHeight: 18 }}>{count}</Text>
        </View>
      ) : null}
    </PressableScale>
  );
}

/** Seçili filtreler; dokununca tek tek kalkar. Filtre yoksa yer kaplamaz. */
export function ActiveFilters({
  period,
  filters,
  onChange,
}: {
  period: EventPeriod;
  filters: EventFilters;
  onChange: (filters: EventFilters) => void;
}) {
  if (countFilters(filters) === 0) return null;
  // Kısa etiketler başta: çoğu durumda hepsi kaydırmadan görünür
  const tags: { label: string; without: EventFilters }[] = [];
  const date = DATES[period].find((item) => item.value === filters.date);
  if (date && date.value !== "all") tags.push({ label: date.label, without: { ...filters, date: "all" } });
  if (filters.near) tags.push({ label: `${filters.near.km} km`, without: { ...filters, near: null } });
  for (const value of filters.types) {
    tags.push({
      label: eventTypeLook(value).label,
      without: { ...filters, types: filters.types.filter((item) => item !== value) },
    });
  }

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ gap: 6 }}>
        {tags.map((tag) => (
          <Pressable
            key={tag.label}
            onPress={() => {
              haptic.select();
              onChange(tag.without);
            }}
            accessibilityRole="button"
            accessibilityLabel={`${tag.label} filtresini kaldır`}
            hitSlop={{ top: 6, bottom: 6 }}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              paddingVertical: 7,
              paddingHorizontal: 11,
              borderRadius: radius.pill,
              backgroundColor: colors.greenTint,
            }}
          >
            <Text style={{ color: colors.green, fontFamily: font.semibold, fontSize: 13 }}>{tag.label}</Text>
            <Icon name="x" size={13} color={colors.green} />
          </Pressable>
        ))}
      </ScrollView>
      <Pressable
        onPress={() => {
          haptic.select();
          onChange(NO_FILTERS);
        }}
        accessibilityRole="button"
        accessibilityLabel="Bütün filtreleri temizle"
        hitSlop={12}
      >
        <Text style={{ color: colors.muted, fontFamily: font.semibold, fontSize: 13 }}>Temizle</Text>
      </Pressable>
    </View>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: 6 }}>
        <Text style={type.heading}>{title}</Text>
        {hint ? <Text style={type.caption}>{hint}</Text> : null}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}>{children}</View>
    </View>
  );
}

// Seçime uyan etkinlik sayısı; bilinmiyorsa null. Art arda dokunuşlarda yalnızca sonuncusu sorulur.
function useEventCount(period: EventPeriod, filters: EventFilters): number | null {
  const [result, setResult] = useState<{ filters: EventFilters; count: number } | null>(null);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      getEventCount(period, filters)
        .then((count) => active && setResult({ filters, count }))
        .catch(() => undefined);
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [period, filters]);
  return result?.filters === filters ? result.count : null;
}

function applyTitle(locating: boolean, count: number | null): string {
  if (locating) return "Konumun alınıyor";
  if (count === null) return "Etkinlikleri göster";
  return count === 0 ? "Uygun etkinlik yok" : `${count} etkinliği göster`;
}

export function EventFilterSheet({
  period,
  initial,
  onApply,
  onClose,
}: {
  period: EventPeriod;
  initial: EventFilters;
  onApply: (filters: EventFilters) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [draft, setDraft] = useState(initial);
  const [locatingKm, setLocatingKm] = useState<number | null>(null);
  const [locationError, setLocationError] = useState<{ text: string; settings: boolean } | null>(null);
  // Konum panel açıkken bir kez alınır; numara, vazgeçilen isteğin sonucunu yok saydırır
  const fix = useRef<LocationFix | null>(null);
  const latestLocating = useRef(0);
  const count = useEventCount(period, draft);
  const locating = locatingKm !== null;

  function toggleType(value: string) {
    const types = draft.types.includes(value) ? draft.types.filter((item) => item !== value) : [...draft.types, value];
    setDraft({ ...draft, types });
  }

  function clearDistance() {
    latestLocating.current++;
    setLocatingKm(null);
    setLocationError(null);
    setDraft((current) => ({ ...current, near: null }));
  }

  async function pickDistance(km: number) {
    const current = ++latestLocating.current;
    setLocationError(null);
    if (!fix.current) {
      setLocatingKm(km);
      const result = await getCurrentLocation();
      if (current !== latestLocating.current) return;
      setLocatingKm(null);
      if (result.kind !== "ok") {
        const denied = result.kind === "denied";
        setLocationError({
          text: denied
            ? "Uzaklığa göre filtrelemek için konum izni gerekli."
            : "Konumun alınamadı. Konum servisinin açık olduğundan emin ol ve tekrar dene.",
          settings: denied && !result.canAskAgain,
        });
        return;
      }
      fix.current = result.fix;
    }
    const { latitude, longitude } = fix.current;
    setDraft((old) => ({ ...old, near: { latitude, longitude, km } }));
  }

  const activeKm = locatingKm ?? draft.near?.km ?? null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: colors.scrim }}>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Filtreleri kapat"
          style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
        />
        <FadeInUp
          style={{
            maxHeight: height - insets.top - space.xxl,
            backgroundColor: colors.background,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            paddingTop: space.md,
            paddingBottom: Math.max(insets.bottom, space.lg),
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingLeft: space.screen,
              paddingRight: space.xs,
            }}
          >
            <Text style={[type.title, { color: colors.green }]}>Filtrele</Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Kapat"
              style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
            >
              <Icon name="x" size={22} color={colors.muted} />
            </Pressable>
          </View>
          <ScrollView
            style={{ flexShrink: 1 }}
            contentContainerStyle={{ gap: space.xl, paddingHorizontal: space.screen, paddingVertical: space.sm }}
          >
            <Section title="Etkinlik türü" hint="birden fazla seçilebilir">
              {EVENT_TYPE_KEYS.map((value) => {
                const { label, icon } = eventTypeLook(value);
                return (
                  <Chip
                    key={value}
                    title={label}
                    icon={icon}
                    active={draft.types.includes(value)}
                    onPress={() => toggleType(value)}
                  />
                );
              })}
            </Section>
            <Section title="Tarih">
              {DATES[period].map(({ value, label }) => (
                <Chip
                  key={value}
                  title={label}
                  active={draft.date === value}
                  onPress={() => setDraft({ ...draft, date: value })}
                />
              ))}
            </Section>
            <Section title="Bana uzaklığı" hint="kuş uçuşu">
              <Chip title="Tümü" active={activeKm === null} onPress={clearDistance} />
              {DISTANCES_KM.map((km) => (
                <Chip key={km} title={`${km} km`} active={activeKm === km} onPress={() => pickDistance(km)} />
              ))}
            </Section>
            {locationError ? (
              <View style={{ gap: space.sm }}>
                <Notice text={locationError.text} tone="error" />
                {locationError.settings ? (
                  <PrimaryButton
                    title="Ayarları aç"
                    variant="secondary"
                    icon="settings"
                    onPress={() => Linking.openSettings()}
                  />
                ) : null}
              </View>
            ) : null}
          </ScrollView>
          <View style={{ flexDirection: "row", gap: 10, paddingHorizontal: space.screen, paddingTop: space.md }}>
            <PrimaryButton
              title="Temizle"
              variant="secondary"
              onPress={() => {
                clearDistance();
                setDraft(NO_FILTERS);
              }}
            />
            <View style={{ flex: 1 }}>
              <PrimaryButton
                title={applyTitle(locating, count)}
                disabled={locating || count === 0}
                onPress={() => onApply(draft)}
              />
            </View>
          </View>
        </FadeInUp>
      </View>
    </Modal>
  );
}
