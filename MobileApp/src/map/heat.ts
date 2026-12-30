import { heatColors } from "@/theme";

// Isı katmanı: gözlemlerden yumuşak geçişli, saydam bir PNG üretir ve haritaya görüntü olarak serilir.
// Hazır ısı haritası bileşeni Apple Haritalar'da çalışmadığı için görüntü burada, ek paket olmadan çizilir.

export type HeatPoint = { latitude: number; longitude: number; heat: number };
export type HeatImage = { uri: string; bounds: [[number, number], [number, number]] };

/** Görüntüdeki bir pikselin ekrandaki boyutu; harita görüntüyü yumuşatarak büyütür. */
const CELL = 3;
/** Çok geniş görünümlerde bellek sınırı */
const MAX_CELLS = 120_000;
const MAX_OPACITY = 0.8;
// Bu sınıra kadar olan pikseller tamamen saydamdır.
const EDGE = 0.04;
const MAX_LATITUDE = 85;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
const mercatorX = (longitude: number) => (longitude + 180) / 360;
const mercatorY = (latitude: number) =>
  0.5 - Math.log(Math.tan(Math.PI / 4 + toRadians(latitude) / 2)) / (2 * Math.PI);

/**
 * bbox: [batı, güney, doğu, kuzey]; worldSize: dünyanın o yakınlıkta ekran pikseli genişliği;
 * radius: bir noktanın ekran pikseli yarıçapı.
 */
export function createHeatImage(
  points: HeatPoint[],
  bbox: [number, number, number, number],
  worldSize: number,
  radius: number,
): HeatImage | null {
  if (points.length === 0) return null;
  const west = Math.max(bbox[0], -180);
  const east = Math.min(bbox[2], 180);
  const south = Math.max(bbox[1], -MAX_LATITUDE);
  const north = Math.min(bbox[3], MAX_LATITUDE);
  const left = mercatorX(west) * worldSize;
  const top = mercatorY(north) * worldSize;
  const spanX = mercatorX(east) * worldSize - left;
  const spanY = mercatorY(south) * worldSize - top;
  if (!(spanX > 0 && spanY > 0)) return null;

  const cell = Math.max(CELL, Math.sqrt((spanX * spanY) / MAX_CELLS));
  const width = Math.max(Math.round(spanX / cell), 1);
  const height = Math.max(Math.round(spanY / cell), 1);
  const field = new Float32Array(width * height);
  const reach = radius / cell;

  for (const point of points) {
    const x = ((mercatorX(point.longitude) * worldSize - left) / spanX) * width - 0.5;
    const y = ((mercatorY(point.latitude) * worldSize - top) / spanY) * height - 0.5;
    for (let row = Math.max(Math.ceil(y - reach), 0); row <= Math.min(y + reach, height - 1); row++) {
      for (let column = Math.max(Math.ceil(x - reach), 0); column <= Math.min(x + reach, width - 1); column++) {
        const distance = ((column - x) ** 2 + (row - y) ** 2) / (reach * reach);
        if (distance >= 1) continue;
        // 8. kuvvetle toplamak yumuşak bir "en büyük" verir: lekeler kaynaşır ama
        // yan yana gelen az yoğun noktalar toplanıp kırmızıya dönmez.
        const squared = (point.heat * (1 - distance) ** 2) ** 2;
        field[row * width + column] += squared * squared * squared * squared;
      }
    }
  }

  const pixels = new Uint8Array(field.length);
  for (let i = 0; i < field.length; i++) {
    if (field[i] > 0) pixels[i] = Math.min(Math.round(field[i] ** 0.125 * 255), 255);
  }
  return { uri: `data:image/png;base64,${encodePng(pixels, width, height)}`, bounds: [[north, east], [south, west]] };
}

// 256 renkli palet: [r, g, b] ve saydamlık. Piksel değeri doğrudan palet sırasıdır.
const palette = new Uint8Array(256 * 3);
const alphas = new Uint8Array(256);
for (let i = 0; i < 256; i++) {
  const position = i / 255;
  const next = Math.max(heatColors.findIndex((stop) => stop.at >= position), 1);
  const from = heatColors[next - 1];
  const to = heatColors[next];
  const ratio = Math.min(Math.max((position - from.at) / (to.at - from.at), 0), 1);
  for (let channel = 0; channel < 3; channel++) {
    const start = 1 + channel * 2;
    const a = parseInt(from.color.slice(start, start + 2), 16);
    const b = parseInt(to.color.slice(start, start + 2), 16);
    palette[i * 3 + channel] = Math.round(a + (b - a) * ratio);
  }
  alphas[i] = Math.round(Math.min(Math.max((position - EDGE) / 0.22, 0), 1) * MAX_OPACITY * 255);
}

const crcTable = new Uint32Array(256).map((_, n) => {
  let value = n;
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value;
});

function chunk(name: string, data: Uint8Array): Uint8Array {
  const bytes = new Uint8Array(data.length + 12);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) bytes[4 + i] = name.charCodeAt(i);
  bytes.set(data, 8);
  let crc = 0xffffffff;
  for (let i = 4; i < data.length + 8; i++) crc = crcTable[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
  view.setUint32(data.length + 8, (crc ^ 0xffffffff) >>> 0);
  return bytes;
}

// Sıkıştırmasız zlib: görüntü küçük olduğu için sıkıştırma kitaplığına gerek yok.
function zlibStored(data: Uint8Array): Uint8Array {
  const BLOCK = 65535;
  const blocks = Math.ceil(data.length / BLOCK);
  const out = new Uint8Array(data.length + blocks * 5 + 6);
  out.set([0x78, 0x01]);
  let position = 2;
  for (let start = 0; start < data.length; start += BLOCK) {
    const part = data.subarray(start, start + BLOCK);
    const size = part.length;
    const last = start + BLOCK >= data.length ? 1 : 0;
    out.set([last, size & 255, size >> 8, ~size & 255, (~size >> 8) & 255], position);
    out.set(part, position + 5);
    position += size + 5;
  }
  let a = 1;
  let b = 0;
  for (let i = 0; i < data.length; i++) {
    a = (a + data[i]) % 65521;
    b = (b + a) % 65521;
  }
  out.set([b >> 8, b & 255, a >> 8, a & 255], position);
  return out;
}

function encodePng(pixels: Uint8Array, width: number, height: number): string {
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header.set([8, 3, 0, 0, 0], 8); // 8 bit, paletli
  const rows = new Uint8Array((width + 1) * height);
  for (let row = 0; row < height; row++) {
    rows.set(pixels.subarray(row * width, (row + 1) * width), row * (width + 1) + 1);
  }
  const parts = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("PLTE", palette),
    chunk("tRNS", alphas),
    chunk("IDAT", zlibStored(rows)),
    chunk("IEND", new Uint8Array(0)),
  ];
  let binary = "";
  for (const part of parts) {
    for (let i = 0; i < part.length; i += 4096) {
      binary += String.fromCharCode(...part.subarray(i, i + 4096));
    }
  }
  return btoa(binary);
}
