import { Href, useRouter } from "expo-router";
import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Text, useWindowDimensions, View } from "react-native";
import MapView, { Marker, Overlay, Region } from "react-native-maps";
import Supercluster from "supercluster";
import { ReleafEvent } from "@/api/events";
import { Observation } from "@/api/observations";
import { getCurrentLocation } from "@/capture/location";
import { FadeInUp, PressableScale } from "@/components/motion";
import { formatWhen, Icon, IconName, Notice, PrimaryButton } from "@/components/ui";
import { densityHeat } from "@/map/density";
import { createHeatImage, HeatImage } from "@/map/heat";
import { colors, font, heatColors, radius, shadow, space, type } from "@/theme";

type LatLng = { latitude: number; longitude: number };
type Layer = "events" | "observations";

const TURKEY: Region = { latitude: 39, longitude: 35.2, latitudeDelta: 11, longitudeDelta: 20 };
const TILE_SIZE = 256;
const EARTH_CIRCUMFERENCE_M = 40_075_017;
// Isı lekesinin yarıçapı: gerçek alan (1 km²'lik daire), ama ekranda hep seçilebilir ve taşmayacak boyda.
const HEAT_RADIUS_M = 564;
const HEAT_RADIUS_MIN = 24;
const HEAT_RADIUS_MAX = 48;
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
  target,
  events,
  observations,
  loading,
  onRefresh,
}: {
  /** Verilirse harita bu konuma gider ve gözlemleri gösterir. */
  target: LatLng | null;
  /** null: sayı bilinmiyor */
  events: ReleafEvent[] | null;
  observations: Observation[] | null;
  loading: boolean;
  onRefresh: () => void;
}) {
  const router = useRouter();
  const mapWidth = useWindowDimensions().width - 2 * space.screen;
  const map = useRef<MapView>(null);
  const fitted = useRef(false);
  const [ready, setReady] = useState(false);
  const [region, setRegion] = useState(TURKEY);
  const [shown, setShown] = useState<Record<Layer, boolean>>({ events: true, observations: true });
  const [lastLayerNote, setLastLayerNote] = useState(false);
  const [selection, setSelection] = useState<{ ids: number[]; index: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [showsUser, setShowsUser] = useState(false);
  const [locationNote, setLocationNote] = useState<string | null>(null);

  const eventItems = useMemo(() => (events ?? []).filter(hasValidLocation), [events]);
  const observationItems = useMemo(() => (observations ?? []).filter(hasValidLocation), [observations]);

  const eventIndex = useMemo(
    () =>
      new Supercluster<{ event: ReleafEvent }>({ radius: 64, extent: TILE_SIZE, maxZoom: MAX_ZOOM }).load(
        eventItems.map((event) => ({
          type: "Feature",
          properties: { event },
          geometry: { type: "Point", coordinates: [event.longitude, event.latitude] },
        })),
      ),
    [eventItems],
  );

  // Çok yakın gözlemler çizimden önce birleştirilir. Isı, içlerindeki en yüksek ısıdır; toplanmaz,
  // bu yüzden uzaklaşınca birbirinden uzak tekil gözlemler kırmızıya dönmez.
  const observationIndex = useMemo(() => {
    const heats = densityHeat(observationItems);
    return new Supercluster<{ heat: number }, { heat: number }>({
      radius: 10,
      extent: TILE_SIZE,
      maxZoom: MAX_ZOOM,
      map: ({ heat }) => ({ heat }),
      reduce: (merged, { heat }) => {
        merged.heat = Math.max(merged.heat, heat);
      },
    }).load(
      observationItems.map((item, index) => ({
        type: "Feature",
        properties: { heat: heats[index] },
        geometry: { type: "Point", coordinates: [item.longitude, item.latitude] },
      })),
    );
  }, [observationItems]);

  const { bbox, zoom, exactZoom } = useMemo(() => {
    const { latitude, longitude, latitudeDelta, longitudeDelta } = region;
    const exact = Math.log2((360 * mapWidth) / TILE_SIZE / longitudeDelta);
    // Ekranın biraz dışı da alınır ki kaydırırken kenarlar boş kalmasın.
    const bounds: [number, number, number, number] = [
      longitude - longitudeDelta * 0.75,
      Math.max(latitude - latitudeDelta * 0.75, -90),
      longitude + longitudeDelta * 0.75,
      Math.min(latitude + latitudeDelta * 0.75, 90),
    ];
    return { bbox: bounds, zoom: Math.min(Math.max(Math.round(exact), 0), MAX_ZOOM), exactZoom: exact };
  }, [region, mapWidth]);

  const eventClusters = useMemo(
    () => (shown.events ? eventIndex.getClusters(bbox, zoom) : []),
    [eventIndex, bbox, zoom, shown.events],
  );
  const heatImage = useMemo(() => {
    if (!shown.observations) return null;
    const worldSize = TILE_SIZE * 2 ** exactZoom;
    const latitude = (bbox[1] + bbox[3]) / 2;
    const metersPerPixel = (EARTH_CIRCUMFERENCE_M / worldSize) * Math.cos((latitude * Math.PI) / 180);
    const heatRadius = Math.min(Math.max(HEAT_RADIUS_M / metersPerPixel, HEAT_RADIUS_MIN), HEAT_RADIUS_MAX);
    const points = observationIndex.getClusters(bbox, zoom).map(({ geometry, properties }) => ({
      longitude: geometry.coordinates[0],
      latitude: geometry.coordinates[1],
      heat: properties.heat,
    }));
    return createHeatImage(points, bbox, worldSize, heatRadius);
  }, [observationIndex, bbox, zoom, exactZoom, shown.observations]);
  const heatLayers = useHeatLayers(heatImage);

  useEffect(() => {
    if (!ready || !target) return;
    fitted.current = true;
    setShown((current) => ({ ...current, observations: true }));
    setSelection(null);
    map.current?.animateToRegion({ ...target, latitudeDelta: 0.02, longitudeDelta: 0.02 });
  }, [ready, target]);

  // Yalnızca ilk veride bir kez sığdırılır; sonraki yenilemeler kullanıcının baktığı yeri değiştirmez.
  useEffect(() => {
    if (fitted.current || !ready || loading) return;
    const points = [...eventItems, ...observationItems];
    if (points.length === 0) return;
    fitted.current = true;
    map.current?.animateToRegion(regionAround(points));
  }, [ready, loading, eventItems, observationItems]);

  useEffect(() => {
    if (!lastLayerNote) return;
    const timer = setTimeout(() => setLastLayerNote(false), 2500);
    return () => clearTimeout(timer);
  }, [lastLayerNote]);

  const toggle = (layer: Layer) => {
    const next = { ...shown, [layer]: !shown[layer] };
    if (!next.events && !next.observations) {
      setLastLayerNote(true);
      return;
    }
    setLastLayerNote(false);
    setShown(next);
    if (!next.events) setSelection(null);
  };

  // Seçim kimlikle tutulur: yenilemede kart güncellenir, silinen kayıt karttan düşer.
  const selected = selection ? eventItems.filter((event) => selection.ids.includes(event.eventId)) : [];

  const openCluster = (clusterId: number, center: LatLng) => {
    const targetZoom = eventIndex.getClusterExpansionZoom(clusterId);
    if (targetZoom > MAX_EXPAND_ZOOM) {
      const leaves = eventIndex.getLeaves(clusterId, Infinity);
      setSelection({ ids: leaves.map((leaf) => leaf.properties.event.eventId), index: 0 });
      return;
    }
    setSelection(null);
    const longitudeDelta = (360 * mapWidth) / TILE_SIZE / 2 ** targetZoom;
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

  const buttonWidth = Math.min((mapWidth - space.sm) / 2, 160);

  return (
    <View style={{ flex: 1, gap: space.md }}>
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
          {/* Harita görüntüsü dokunmayı yakalamaz ve pinlerin altında çizilir. */}
          {heatLayers.map((layer) => (
            <Overlay key={layer.id} image={{ uri: layer.uri }} bounds={layer.bounds} />
          ))}
          {eventClusters.map((feature) => {
            const [longitude, latitude] = feature.geometry.coordinates;
            const coordinate = { latitude, longitude };
            if ("cluster" in feature.properties) {
              const { cluster_id: id, point_count: count } = feature.properties;
              return (
                <MapMarker
                  key={`cluster-${id}-${count}`}
                  coordinate={coordinate}
                  label={`${count} etkinlik, yakınlaştır`}
                  onPress={() => openCluster(id, coordinate)}
                >
                  <ClusterBubble count={count} />
                </MapMarker>
              );
            }
            const { event } = feature.properties;
            return (
              <MapMarker
                key={`event-${event.eventId}`}
                coordinate={coordinate}
                label={`Etkinlik: ${event.title}`}
                onPress={() => setSelection({ ids: [event.eventId], index: 0 })}
              >
                <EventDot />
              </MapMarker>
            );
          })}
        </MapView>

        <View
          pointerEvents="box-none"
          style={{ position: "absolute", top: space.md, left: space.md, right: space.md, gap: space.sm }}
        >
          <View pointerEvents="box-none" style={{ alignItems: "flex-end" }}>
            <RoundButton icon="refresh-cw" label="Haritayı yenile" busy={loading} onPress={onRefresh} />
          </View>
          {lastLayerNote ? (
            <View accessibilityLiveRegion="polite">
              <Notice text="En az biri açık kalmalı." />
            </View>
          ) : null}
          {locationNote ? <Notice text={locationNote} /> : null}
        </View>

        <View
          pointerEvents="box-none"
          style={{ position: "absolute", bottom: ATTRIBUTION_SPACE, left: space.md, right: space.md, gap: space.sm }}
        >
          <View pointerEvents="box-none" style={{ alignItems: "flex-end" }}>
            <RoundButton icon="crosshair" label="Konumuma git" busy={locating} onPress={goToMyLocation} />
          </View>
          {selection && selected.length > 0 ? (
            <DetailCard
              events={selected}
              index={Math.min(selection.index, selected.length - 1)}
              onIndex={(index) => setSelection({ ...selection, index })}
              onClose={() => setSelection(null)}
              onOpenEvent={(eventId) => router.push(`/events/${eventId}` as Href)}
            />
          ) : null}
        </View>
      </View>
      <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: space.sm }}>
        <LayerButton
          title="Gözlemler"
          count={observations?.length}
          active={shown.observations}
          width={buttonWidth}
          swatches={heatColors.map((stop) => stop.color)}
          onPress={() => toggle("observations")}
        />
        <LayerButton
          title="Etkinlikler"
          count={events?.length}
          active={shown.events}
          width={buttonWidth}
          swatches={[colors.green]}
          onPress={() => toggle("events")}
        />
      </View>
    </View>
  );
}

// Yeni görüntü telefonda çözülene kadar eskisi altta kalır; yoksa her kaydırmada katman yanıp söner.
function useHeatLayers(image: HeatImage | null): (HeatImage & { id: number })[] {
  const nextId = useRef(0);
  const [layers, setLayers] = useState<(HeatImage & { id: number })[]>([]);
  useEffect(() => {
    if (!image) {
      setLayers([]);
      return;
    }
    const layer = { ...image, id: nextId.current++ };
    setLayers((current) => [...current.slice(-1), layer]);
    const timer = setTimeout(() => setLayers([layer]), 250);
    return () => clearTimeout(timer);
  }, [image]);
  return layers;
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

function EventDot() {
  return (
    <View collapsable={false} style={{ width: TOUCH, height: TOUCH, alignItems: "center", justifyContent: "center" }}>
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 10,
          borderWidth: 3,
          borderColor: colors.white,
          backgroundColor: colors.green,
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
  events,
  index,
  onIndex,
  onClose,
  onOpenEvent,
}: {
  events: ReleafEvent[];
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
  onOpenEvent: (eventId: number) => void;
}) {
  const event = events[index];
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
              {event.title}
            </Text>
            <Text style={type.caption}>{formatWhen(event.eventDate)}</Text>
            <Text style={type.caption} numberOfLines={2}>
              {event.location}
            </Text>
          </View>
          <CardButton icon="x" label="Kartı kapat" onPress={onClose} />
        </View>
        <PrimaryButton title="Detayları gör" onPress={() => onOpenEvent(event.eventId)} />
        {events.length > 1 ? (
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <CardButton
              icon="chevron-left"
              label="Önceki etkinlik"
              onPress={() => onIndex((index - 1 + events.length) % events.length)}
            />
            <Text style={type.caption}>
              Bu noktada {index + 1} / {events.length}
            </Text>
            <CardButton icon="chevron-right" label="Sonraki etkinlik" onPress={() => onIndex((index + 1) % events.length)} />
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

// Haritadaki katmanı açıp kapatır; renk örnekleri lejant yerine geçer. Sayı bilinmiyorsa gösterilmez.
function LayerButton({
  title,
  count,
  active,
  width,
  swatches,
  onPress,
}: {
  title: string;
  count: number | undefined;
  active: boolean;
  width: number;
  swatches: string[];
  onPress: () => void;
}) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="switch"
      accessibilityLabel={count === undefined ? title : `${title}, ${count} kayıt`}
      accessibilityState={{ checked: active }}
      style={({ pressed }) => ({
        width,
        minHeight: 52,
        paddingVertical: space.sm,
        paddingHorizontal: space.md,
        justifyContent: "center",
        gap: space.xs,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: active ? colors.green : colors.lineStrong,
        backgroundColor: active ? colors.greenTint : colors.card,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.xs + 2 }}>
        <Icon name={active ? "check-circle" : "circle"} size={16} color={active ? colors.green : colors.muted} />
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={1.2}
          style={{ flexShrink: 1, color: active ? colors.green : colors.muted, fontFamily: font.semibold, fontSize: 14 }}
        >
          {title}
        </Text>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ flexDirection: "row", borderRadius: radius.pill, overflow: "hidden" }}>
          {swatches.map((color) => (
            <View key={color} style={{ width: 10, height: 10, backgroundColor: color }} />
          ))}
        </View>
        <Text style={type.caption} maxFontSizeMultiplier={1.2}>
          {count === undefined ? "" : count > 999 ? "999+" : count}
        </Text>
      </View>
    </PressableScale>
  );
}
