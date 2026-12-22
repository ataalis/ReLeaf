import { useEffect } from 'react';
import { useMap } from 'react-leaflet';

// Ana sayfa ve etkinlik detayı haritalarının ortak kuralları

// Pinlerin çizildiği dünya kopyaları: haritanın o an bulunduğu dünya ve sağ/sol komşuları.
// Harita bir dünya sınırını geçince kopyalar onunla birlikte kayar; komşular zaten çizili
// olduğu için ekrandaki hiçbir pin kaybolmaz. Etkinlik verisi tek kez tutulur.
export const WORLD_OFFSETS = [-360, 0, 360];

// Haritanın merkezinin bulunduğu dünya kopyasını izler (0: ana dünya, 1: sağdaki, -1: soldaki...)
export const WorldTracker = ({ onWorldChange }) => {
  const map = useMap();

  useEffect(() => {
    const update = () => onWorldChange(Math.round(map.getCenter().lng / 360));
    update();
    map.on('move', update);
    return () => {
      map.off('move', update);
    };
  }, [map, onWorldChange]);

  return null;
};

// Harita yatayda sonsuz döner; sınır yalnızca dikeyde (kutuplarda gri boşluk çıkmasın)
export const MapSettings = () => {
  const map = useMap();

  useEffect(() => {
    // En uzak yakınlaştırma kutunun boyutuna göre: dünya hiçbir zaman kutudan dar/kısa olmasın,
    // böylece aynı kıta ekranda iki kez görünmez. Her yakınlaştırma seviyesinde dünya 256 * 2^z piksel.
    const updateMinZoom = () => {
      const { x, y } = map.getSize();
      const side = Math.max(x, y);
      if (!side) return;
      // Tam sayıya yukarı yuvarlanır: kümeleme kütüphanesi (markercluster) küsuratlı minZoom'da
      // diğerlerinden uzak, tek başına duran pinleri hiç çizmiyor.
      map.setMinZoom(Math.max(0, Math.ceil(Math.log2(side / 256))));
    };
    updateMinZoom();
    map.on('resize', updateMinZoom);

    // Yatayda pratikte sınırsız. Harita hiçbir zaman geri ışınlanmaz (worldCopyJump kapalı):
    // ışınlama karoları baştan yükletip ekranı bir an griye boyuyordu.
    map.setMaxBounds([
      [-85, -100000],
      [85, 100000],
    ]);
    map.options.maxBoundsViscosity = 1.0;

    return () => {
      map.off('resize', updateMinZoom);
    };
  }, [map]);

  return null;
};
