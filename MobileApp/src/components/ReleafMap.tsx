import { Href, useRouter } from "expo-router";
import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Text, useWindowDimensions, View } from "react-native";
import MapView, { Marker, Region } from "react-native-maps";
import Supercluster from "supercluster";
import { ReleafEvent } from "@/api/events";
import { Observation, OBSERVATION_STATUS_LABEL } from "@/api/observations";
import { getCurrentLocation } from "@/capture/location";
import { FadeInUp, PressableScale } from "@/components/motion";
import { formatWhen, Icon, IconName, Notice, PrimaryButton } from "@/components/ui";
import { colors, font, radius, shadow, space, type } from "@/theme";

type LatLng = { latitude: number; longitude: number };
type MapItem = LatLng & { key: string } & (
    | { kind: "event"; event: ReleafEvent }
    | { kind: "observation"; observation: Observation }
  );

const TURKEY: Region = { latitude: 39, longitude: 35.2, latitudeDelta: 11, longitudeDelta: 20 };
const TILE_SIZE = 256;
const MAX_ZOOM = 20;
// Bu yakınlıkta da ayrılmayan noktalar neredeyse aynı yerdedir; yakınlaşmak yerine kartta gezilir.
const MAX_EXPAND_ZOOM = 18;
const TOUCH = 44;
// Kontroller bu kadar yukarıda durur; altta harita sağlayıcısının logosu ve yasal yazısı görünür kalır.
const ATTRIBUTION_SPACE = 36;

function hasValidLocation({ latitude, longitude }: LatLng): boolean {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180 &&
    !(latitude === 0 && longitude === 0)
  );
}

function regionAround(items: LatLng[]): Region {
  const lats = items.map((item) => item.latitude);
  const lngs = items.map((item) => item.longitude);
  const minLat = lats.reduce((a, b) => Math.min(a, b));
  const maxLat = lats.reduce((a, b) => Math.max(a, b));
  const minLng = lngs.reduce((a, b) => Math.min(a, b));
  const maxLng = lngs.reduce((a, b) => Math.max(a, b));
  // Alt sınır, tek noktada aşırı yakınlaşmayı önler; pay, kenardaki noktaları butonlardan uzak tutar.
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.min(Math.max((maxLat - minLat) * 1.6, 0.05), 150),
    longitudeDelta: Math.min(Math.max((maxLng - minLng) * 1.4, 0.05), 300),
  };
}

export function ReleafMap({
  events,
  observations,
  loading,
  onRefresh,
}: {
  events: ReleafEvent[];
  observations: Observation[];
  loading: boolean;
  onRefresh: () => void;
}) {
  const router = useRouter();
  const mapWidth = useWindowDimensions().width - 2 * space.screen;
  const map = useRef<MapView>(null);
  const fitted = useRef(false);
  const [ready, setReady] = useState(false);
  const [region, setRegion] = useState(TURKEY);
  const [selection, setSelection] = useState<{ keys: string[]; index: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [showsUser, setShowsUser] = useState(false);
  const [locationNote, setLocationNote] = useState<string | null>(null);

  const items = useMemo<MapItem[]>(
    () =>
      [
        ...events.map((event) => ({
          kind: "event" as const,
          key: `event-${event.eventId}`,
          latitude: event.latitude,
          longitude: event.longitude,
          event,
        })),
        ...observations.map((observation) => ({
          kind: "observation" as const,
          key: `obs-${observation.observationId}`,
          latitude: observation.latitude,
          longitude: observation.longitude,
          observation,
        })),
      ].filter(hasValidLocation),
    [events, observations],
  );

  const clusterIndex = useMemo(
    () =>
      new Supercluster<{ item: MapItem }>({ radius: 64, extent: TILE_SIZE, maxZoom: MAX_ZOOM }).load(
        items.map((item) => ({
          type: "Feature",
          properties: { item },
          geometry: { type: "Point", coordinates: [item.longitude, item.latitude] },
        })),
      ),
    [items],
  );

  const visible = useMemo(() => {
    const { latitude, longitude, latitudeDelta, longitudeDelta } = region;
    const zoom = Math.round(Math.log2((360 * mapWidth) / TILE_SIZE / longitudeDelta));
    // Ekranın biraz dışı da alınır ki kaydırırken kenarlar boş kalmasın.
    return clusterIndex.getClusters(
      [
        longitude - longitudeDelta * 0.75,
        Math.max(latitude - latitudeDelta * 0.75, -90),
        longitude + longitudeDelta * 0.75,
        Math.min(latitude + latitudeDelta * 0.75, 90),
      ],
      Math.min(Math.max(zoom, 0), MAX_ZOOM),
    );
  }, [clusterIndex, region, mapWidth]);

  // Yalnızca ilk veride bir kez sığdırılır; sonraki yenilemeler kullanıcının baktığı yeri değiştirmez.
  useEffect(() => {
    if (fitted.current || !ready || loading || items.length === 0) return;
    fitted.current = true;
    map.current?.animateToRegion(regionAround(items));
  }, [ready, loading, items]);

  // Seçim anahtarla tutulur: yenilemede kart güncellenir, silinen kayıt karttan düşer.
  const selected = selection ? items.filter((item) => selection.keys.includes(item.key)) : [];

  const openCluster = (clusterId: number, center: LatLng) => {
    const zoom = clusterIndex.getClusterExpansionZoom(clusterId);
    if (zoom > MAX_EXPAND_ZOOM) {
      const leaves = clusterIndex.getLeaves(clusterId, Infinity);
      setSelection({ keys: leaves.map((leaf) => leaf.properties.item.key), index: 0 });
      return;
    }
    setSelection(null);
    const longitudeDelta = (360 * mapWidth) / TILE_SIZE / 2 ** zoom;
    // Enlem aralığı bilerek küçük: yakınlığı ekran genişliği belirler, balon kesin açılır.
    const latitudeDelta = longitudeDelta * 0.5 * Math.cos((center.latitude * Math.PI) / 180);
    map.current?.animateToRegion({ ...center, latitudeDelta, longitudeDelta });
  };

  const goToMyLocation = async () => {
    setLocationNote(null);
    setLocating(true);
    const result = await getCurrentLocation();
    setLocating(false);
    if (result.kind === "ok") {
      setShowsUser(true);
      const { latitude, longitude } = result.fix;
      map.current?.animateToRegion({ latitude, longitude, latitudeDelta: 0.05, longitudeDelta: 0.05 });
    } else {
      setLocationNote(
        result.kind === "denied"
          ? "Konum izni verilmedi. Telefon ayarlarından izin verebilirsin."
          : "Konumun alınamadı. Konum servisinin açık olduğundan emin ol.",
      );
    }
  };

  return (
    <View
      style={{
        flex: 1,
        borderRadius: radius.lg,
        backgroundColor: colors.greenTint,
        borderWidth: 1,
        borderColor: colors.line,
        overflow: "hidden",
      }}
    >
      <MapView
        ref={map}
        style={{ flex: 1 }}
        initialRegion={TURKEY}
        userInterfaceStyle="light"
        // Yuvarlak köşe logoyu kesmesin
        mapPadding={{ top: 0, right: 0, bottom: space.xs, left: space.sm }}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        moveOnMarkerPress={false}
        showsUserLocation={showsUser}
        showsMyLocationButton={false}
        onMapReady={() => setReady(true)}
        onRegionChangeComplete={setRegion}
        onPress={() => {
          setSelection(null);
          setLocationNote(null);
        }}
      >
        {visible.map((feature) => {
          const [longitude, latitude] = feature.geometry.coordinates;
          const coordinate = { latitude, longitude };
          if ("cluster" in feature.properties) {
            const { cluster_id: id, point_count: count } = feature.properties;
            return (
              <MapMarker
                key={`cluster-${id}-${count}`}
                coordinate={coordinate}
                label={`${count} kayıt, yakınlaştır`}
                onPress={() => openCluster(id, coordinate)}
              >
                <ClusterBubble count={count} />
              </MapMarker>
            );
          }
          const { item } = feature.properties;
          return (
            <MapMarker
              key={item.key}
              coordinate={coordinate}
              label={item.kind === "event" ? `Etkinlik: ${item.event.title}` : "Atık gözlemi"}
              onPress={() => setSelection({ keys: [item.key], index: 0 })}
            >
              <Dot color={item.kind === "event" ? colors.green : colors.observation} />
            </MapMarker>
          );
        })}
      </MapView>

      <View
        pointerEvents="box-none"
        style={{ position: "absolute", top: space.md, left: space.md, right: space.md, gap: space.sm }}
      >
        <View pointerEvents="box-none" style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <RoundButton icon="refresh-cw" label="Haritayı yenile" busy={loading} onPress={onRefresh} />
          <EventsButton count={events.length} onPress={() => router.push("/events")} />
        </View>
        {locationNote ? <Notice text={locationNote} /> : null}
      </View>

      <View
        pointerEvents="box-none"
        style={{ position: "absolute", bottom: ATTRIBUTION_SPACE, left: space.md, right: space.md, gap: space.sm }}
      >
        <View
          pointerEvents="box-none"
          style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}
        >
          <Legend />
          <RoundButton icon="crosshair" label="Konumuma git" busy={locating} onPress={goToMyLocation} />
        </View>
        {selection && selected.length > 0 ? (
          <DetailCard
            items={selected}
            index={Math.min(selection.index, selected.length - 1)}
            onIndex={(index) => setSelection({ ...selection, index })}
            onClose={() => setSelection(null)}
            onOpenEvent={(eventId) => router.push(`/events/${eventId}` as Href)}
          />
        ) : null}
      </View>
    </View>
  );
}

function MapMarker({
  coordinate,
  label,
  onPress,
  children,
}: {
  coordinate: LatLng;
  label: string;
  onPress: () => void;
  children: ReactNode;
}) {
  // Android marker görünümünü resme çevirir: çizilene kadar izlenir, sonra performans için kapatılır.
  const [tracks, setTracks] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setTracks(false), 500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Marker
      coordinate={coordinate}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={tracks}
      stopPropagation
      onPress={onPress}
      accessibilityLabel={label}
    >
      {children}
    </Marker>
  );
}

function Dot({ color }: { color: string }) {
  return (
    <View collapsable={false} style={{ width: TOUCH, height: TOUCH, alignItems: "center", justifyContent: "center" }}>
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 10,
          borderWidth: 3,
          borderColor: colors.white,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

function ClusterBubble({ count }: { count: number }) {
  const size = count < 10 ? 36 : count < 100 ? 44 : 52;
  return (
    <View
      collapsable={false}
      style={{ padding: 6, borderRadius: radius.pill, backgroundColor: colors.clusterHalo }}
    >
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.green,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text allowFontScaling={false} style={{ color: colors.white, fontFamily: font.semibold, fontSize: 14 }}>
          {count > 999 ? "999+" : count}
        </Text>
      </View>
    </View>
  );
}

function DetailCard({
  items,
  index,
  onIndex,
  onClose,
  onOpenEvent,
}: {
  items: MapItem[];
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
  onOpenEvent: (eventId: number) => void;
}) {
  const item = items[index];
  return (
    <FadeInUp>
      <View
        style={{
          backgroundColor: colors.card,
          borderRadius: radius.md,
          padding: space.card,
          gap: space.sm,
          boxShadow: shadow.overlay,
        }}
      >
        <View style={{ flexDirection: "row", gap: space.sm }}>
          <View style={{ flex: 1, gap: space.xs }}>
            <Text style={type.heading} numberOfLines={2}>
              {item.kind === "event" ? item.event.title : "Atık gözlemi"}
            </Text>
            <Text style={type.caption}>
              {formatWhen(item.kind === "event" ? item.event.eventDate : item.observation.capturedAt)}
            </Text>
            <Text style={type.caption} numberOfLines={2}>
              {item.kind === "event"
                ? item.event.location
                : (OBSERVATION_STATUS_LABEL[item.observation.analysisStatus] ?? item.observation.analysisStatus)}
            </Text>
          </View>
          <CardButton icon="x" label="Kartı kapat" onPress={onClose} />
        </View>
        {item.kind === "event" ? (
          <PrimaryButton title="Detayları gör" onPress={() => onOpenEvent(item.event.eventId)} />
        ) : null}
        {items.length > 1 ? (
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <CardButton
              icon="chevron-left"
              label="Önceki kayıt"
              onPress={() => onIndex((index - 1 + items.length) % items.length)}
            />
            <Text style={type.caption}>
              Bu noktada {index + 1} / {items.length}
            </Text>
            <CardButton icon="chevron-right" label="Sonraki kayıt" onPress={() => onIndex((index + 1) % items.length)} />
          </View>
        ) : null}
      </View>
    </FadeInUp>
  );
}

function CardButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{ width: TOUCH, height: TOUCH, alignItems: "center", justifyContent: "center" }}
    >
      <Icon name={icon} size={20} color={colors.muted} />
    </PressableScale>
  );
}

function RoundButton({
  icon,
  label,
  busy,
  onPress,
}: {
  icon: IconName;
  label: string;
  busy: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy, disabled: busy }}
      style={({ pressed }) => ({
        width: TOUCH,
        height: TOUCH,
        borderRadius: radius.pill,
        backgroundColor: pressed ? colors.surface : colors.card,
        boxShadow: shadow.raised,
        alignItems: "center",
        justifyContent: "center",
      })}
    >
      {busy ? <ActivityIndicator color={colors.green} /> : <Icon name={icon} size={20} color={colors.green} />}
    </PressableScale>
  );
}

// Etkinlikler burada listelenmez; buton Etkinlikler sekmesini açar. Sayı bilinmiyorsa gösterilmez.
function EventsButton({ count, onPress }: { count: number; onPress: () => void }) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `Etkinlikler, ${count} yaklaşan etkinlik` : "Etkinlikler"}
      style={({ pressed }) => ({
        height: TOUCH,
        paddingHorizontal: 14,
        borderRadius: radius.pill,
        backgroundColor: pressed ? colors.surface : colors.card,
        boxShadow: shadow.raised,
        flexDirection: "row",
        alignItems: "center",
        gap: space.sm,
      })}
    >
      <Icon name="calendar" size={18} color={colors.green} />
      <Text style={{ color: colors.green, fontFamily: font.semibold, fontSize: 14 }}>Etkinlikler</Text>
      {count > 0 ? (
        <View
          style={{
            minWidth: 22,
            paddingVertical: 2,
            paddingHorizontal: 6,
            borderRadius: radius.pill,
            backgroundColor: colors.green,
            alignItems: "center",
          }}
        >
          <Text style={{ color: colors.white, fontFamily: font.semibold, fontSize: 12 }}>
            {count > 999 ? "999+" : count}
          </Text>
        </View>
      ) : null}
    </PressableScale>
  );
}

function Legend() {
  return (
    <View
      style={{
        flexDirection: "row",
        gap: space.md,
        paddingVertical: space.sm,
        paddingHorizontal: space.md,
        borderRadius: radius.md,
        backgroundColor: colors.card,
        boxShadow: shadow.raised,
      }}
    >
      <LegendItem color={colors.green} label="Etkinlik" />
      <LegendItem color={colors.observation} label="Gözlem" />
    </View>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: space.xs + 2 }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
      <Text style={type.caption}>{label}</Text>
    </View>
  );
}
