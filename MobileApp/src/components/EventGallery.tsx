import { useState } from "react";
import { FlatList, Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EventDetail, EventPhoto, PhotoPhase } from "@/api/events";
import { observationImageUrl } from "@/api/observations";
import { BeforeAfterSlider } from "@/components/BeforeAfterSlider";
import { FadeImage } from "@/components/FadeImage";
import { PhotoLabel } from "@/components/PhotoLabel";
import { Icon } from "@/components/ui";
import { colors, font, radius, space } from "@/theme";

export const GALLERY_HEIGHT = 220;
const THUMBNAILS = 5;
const MAX_DOTS = 8;

const PHASE_LABEL: Record<PhotoPhase, string | null> = { before: "Önce", after: "Sonra", general: null };

// Önce ve sonra fotoğrafı varsa sürgülü karşılaştırma ve altında bütün fotoğraflar;
// yoksa yana kaydırılan fotoğraflar. Fotoğrafa dokununca tam ekran açılır.
export function EventGallery({ photos, comparison }: Pick<EventDetail, "photos" | "comparison">) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  if (photos.length === 0) return null;

  return (
    <View style={{ gap: space.sm }}>
      {comparison ? (
        <>
          <BeforeAfterSlider before={comparison.before.filePath} after={comparison.after.filePath} height={GALLERY_HEIGHT} />
          <Thumbnails photos={photos} onOpen={setOpenIndex} />
        </>
      ) : (
        <Carousel photos={photos} onOpen={setOpenIndex} />
      )}
      {openIndex != null ? <Viewer photos={photos} initialIndex={openIndex} onClose={() => setOpenIndex(null)} /> : null}
    </View>
  );
}

function Carousel({ photos, onOpen }: { photos: EventPhoto[]; onOpen: (index: number) => void }) {
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const current = Math.min(index, photos.length - 1);
  const label = PHASE_LABEL[photos[current].phase];

  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{ height: GALLERY_HEIGHT, borderRadius: radius.lg, overflow: "hidden", backgroundColor: colors.greenTint }}
    >
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={(event) => {
          if (width > 0) setIndex(Math.max(0, Math.round(event.nativeEvent.contentOffset.x / width)));
        }}
      >
        {photos.map((photo, position) => (
          <Pressable
            // Kart önizlemesindeki fotoğraf tam liste gelince yeniden yüklenmesin diye sırası kullanılır
            key={position}
            onPress={() => onOpen(position)}
            accessibilityRole="imagebutton"
            accessibilityLabel={`${position + 1}. fotoğrafı büyüt`}
          >
            {/* Komşular dışındaki fotoğraflar kaydırılınca yüklenir */}
            {Math.abs(position - current) <= 1 ? (
              <FadeImage source={{ uri: observationImageUrl(photo.filePath) }} resizeMethod="resize" style={{ width, height: GALLERY_HEIGHT }} />
            ) : (
              <View style={{ width, height: GALLERY_HEIGHT }} />
            )}
          </Pressable>
        ))}
      </ScrollView>
      {label ? <PhotoLabel text={label} side="left" /> : null}
      {photos.length > 1 ? <PhotoLabel text={`${current + 1} / ${photos.length}`} side="right" /> : null}
      {photos.length > 1 && photos.length <= MAX_DOTS ? (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            bottom: space.md,
            left: 0,
            right: 0,
            flexDirection: "row",
            justifyContent: "center",
            gap: 6,
          }}
        >
          {photos.map((photo, position) => (
            <View
              key={photo.mediaId}
              style={{
                width: 7,
                height: 7,
                borderRadius: radius.pill,
                backgroundColor: colors.white,
                opacity: position === current ? 1 : 0.5,
              }}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function Thumbnails({ photos, onOpen }: { photos: EventPhoto[]; onOpen: (index: number) => void }) {
  const shown = photos.length > THUMBNAILS ? THUMBNAILS - 1 : photos.length;
  const cell = { flex: 1, height: 56, borderRadius: radius.sm, overflow: "hidden", backgroundColor: colors.greenTint } as const;

  return (
    <View style={{ flexDirection: "row", gap: space.sm }}>
      {Array.from({ length: THUMBNAILS }, (_, index) => {
        if (index < shown) {
          return (
            <Pressable
              key={index}
              onPress={() => onOpen(index)}
              accessibilityRole="imagebutton"
              accessibilityLabel={`${index + 1}. fotoğrafı büyüt`}
              style={cell}
            >
              <FadeImage
                source={{ uri: observationImageUrl(photos[index].filePath) }}
                resizeMethod="resize"
                style={{ width: "100%", height: "100%" }}
              />
            </Pressable>
          );
        }
        if (index < photos.length) {
          return (
            <Pressable
              key={index}
              onPress={() => onOpen(index)}
              accessibilityRole="button"
              accessibilityLabel={`${photos.length - shown} fotoğraf daha`}
              style={[cell, { alignItems: "center", justifyContent: "center" }]}
            >
              <Text style={{ fontSize: 14, fontFamily: font.semibold, color: colors.green }}>+{photos.length - shown}</Text>
            </Pressable>
          );
        }
        // Az fotoğrafta küçük resimler genişlemesin diye boş yer
        return <View key={index} style={{ flex: 1 }} />;
      })}
    </View>
  );
}

function Viewer({ photos, initialIndex, onClose }: { photos: EventPhoto[]; initialIndex: number; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(initialIndex);
  const label = PHASE_LABEL[photos[index].phase];

  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={{ flex: 1, backgroundColor: colors.greenDark }}>
        <FlatList
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          data={photos}
          keyExtractor={(photo) => String(photo.mediaId)}
          initialScrollIndex={initialIndex}
          initialNumToRender={1}
          windowSize={3}
          getItemLayout={(_, position) => ({ length: width, offset: width * position, index: position })}
          onScroll={(event) => {
            const next = Math.round(event.nativeEvent.contentOffset.x / width);
            setIndex(Math.min(photos.length - 1, Math.max(0, next)));
          }}
          scrollEventThrottle={32}
          renderItem={({ item }) => (
            <FadeImage source={{ uri: observationImageUrl(item.filePath) }} resizeMode="contain" style={{ width, height }} />
          )}
        />
        <View
          style={{
            position: "absolute",
            top: insets.top + space.sm,
            left: space.screen,
            right: space.screen,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text style={{ color: colors.white, fontFamily: font.semibold, fontSize: 15 }}>
            {index + 1} / {photos.length}
            {label ? ` · ${label}` : ""}
          </Text>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Kapat"
            style={{
              width: 44,
              height: 44,
              borderRadius: radius.pill,
              backgroundColor: colors.scrim,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="x" size={22} color={colors.white} />
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
