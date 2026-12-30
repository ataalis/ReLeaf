import { contours } from "d3-contour";

// Gözlem yoğunluğunu ısı haritası gibi iç içe renk bantlarına çevirir.
// Lekenin boyutu ekrana göredir (her yakınlıkta görünsün diye); ulaşabileceği en sıcak renk ise
// density.ts'in gerçek alandan hesapladığı kademeye bağlıdır. Uzaklaşmak rengi ısıtmaz.

type LatLng = { latitude: number; longitude: number };
export type HeatPoint = LatLng & { level: number };
/** band: renk sırası, 0 en soğuk (HEAT_THRESHOLDS ile aynı uzunluktaki renk skalasının sırası) */
export type HeatArea = { band: number; coordinates: LatLng[]; holes: LatLng[][] };
/** Yakınlık seviyesindeki dünya pikseli cinsinden kutu */
export type HeatBox = { x0: number; y0: number; x1: number; y1: number };

const TILE_SIZE = 256;
const BLOCK = 240;
const STEP = 5;
export const HEAT_RADIUS = 32;

const HEAT_THRESHOLDS = [0.06, 0.16, 0.27, 0.37, 0.47, 0.55, 0.65, 0.75, 0.85, 0.94];
// Kademenin leke ortasındaki sıcaklığı: tek gözlem camgöbeğinde kalır, 21+ kırmızıya ulaşır.
const LEVEL_HEAT = [0.42, 0.6, 0.82, 0.93, 1.15];

const worldSize = (zoom: number) => TILE_SIZE * 2 ** zoom;

function toWorld({ latitude, longitude }: LatLng, zoom: number): [number, number] {
  const sin = Math.sin((Math.min(Math.max(latitude, -85), 85) * Math.PI) / 180);
  const size = worldSize(zoom);
  return [(longitude / 360 + 0.5) * size, (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size];
}

function toLatLng(x: number, y: number, zoom: number): LatLng {
  const size = worldSize(zoom);
  return {
    latitude: (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / size))) * 180) / Math.PI,
    longitude: (x / size - 0.5) * 360,
  };
}

/** Görünen bölgeyi bloklara yuvarlar: küçük kaydırmalarda kutu değişmez, ısı katmanı yeniden çizilmez. */
export function heatBox(northWest: LatLng, southEast: LatLng, zoom: number): HeatBox {
  const [left, top] = toWorld(northWest, zoom);
  const [right, bottom] = toWorld(southEast, zoom);
  return {
    x0: Math.floor(left / BLOCK) * BLOCK,
    y0: Math.floor(top / BLOCK) * BLOCK,
    x1: Math.ceil(right / BLOCK) * BLOCK,
    y1: Math.ceil(bottom / BLOCK) * BLOCK,
  };
}

/** [batı, güney, doğu, kuzey]; kenardaki lekeler kesilmesin diye bir yarıçap geniştir. */
export function heatBounds({ x0, y0, x1, y1 }: HeatBox, zoom: number): [number, number, number, number] {
  const northWest = toLatLng(x0 - HEAT_RADIUS, y0 - HEAT_RADIUS, zoom);
  const southEast = toLatLng(x1 + HEAT_RADIUS, y1 + HEAT_RADIUS, zoom);
  return [northWest.longitude, southEast.latitude, southEast.longitude, northWest.latitude];
}

export function heatAreas(points: HeatPoint[], { x0, y0, x1, y1 }: HeatBox, zoom: number): HeatArea[] {
  if (points.length === 0) return [];
  const columns = Math.round((x1 - x0) / STEP);
  const rows = Math.round((y1 - y0) / STEP);
  // gaps: soğuk lekelerin yumuşak birleşimi (1 - çarpım). hottest: en sıcak nokta; toplanmaz ki
  // uzaklaşınca üst üste binen seyrek gözlemler kırmızıya dönmesin.
  const gaps = new Float32Array(columns * rows).fill(1);
  const hottest = new Float32Array(columns * rows);

  for (const point of points) {
    const [worldX, worldY] = toWorld(point, zoom);
    // d3-contour değerleri hücre ortasında kabul eder
    const x = (worldX - x0) / STEP - 0.5;
    const y = (worldY - y0) / STEP - 0.5;
    const radius = HEAT_RADIUS / STEP;
    for (let row = Math.max(Math.ceil(y - radius), 0); row <= Math.min(y + radius, rows - 1); row++) {
      for (let column = Math.max(Math.ceil(x - radius), 0); column <= Math.min(x + radius, columns - 1); column++) {
        const falloff = 1 - ((column - x) ** 2 + (row - y) ** 2) / radius ** 2;
        if (falloff <= 0) continue;
        const strength = falloff * falloff;
        const cell = row * columns + column;
        gaps[cell] *= 1 - strength;
        hottest[cell] = Math.max(hottest[cell], strength * LEVEL_HEAT[point.level]);
      }
    }
  }

  const heat = Array.from(hottest, (value, cell) => Math.max(value, (1 - gaps[cell]) * LEVEL_HEAT[0]));
  const toRing = (ring: number[][]) => ring.map(([x, y]) => toLatLng(x0 + x * STEP, y0 + y * STEP, zoom));

  return contours()
    .size([columns, rows])
    .thresholds(HEAT_THRESHOLDS)(heat)
    .flatMap((contour, band) =>
      contour.coordinates.map(([outer, ...holes]) => ({ band, coordinates: toRing(outer), holes: holes.map(toRing) })),
    );
}
