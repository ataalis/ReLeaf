// Gözlem yoğunluğu: her gözlemin çevresindeki 1 km²'de (564 m yarıçaplı daire) kaç gözlem olduğu.
// Gerçek mesafeyle hesaplanır, haritanın yakınlığından etkilenmez. Formül değişince yalnızca bu dosya değişir.
// Çok gözlem çok kirlilik demek değildir: kaç kişinin bildirdiği ve atık miktarı henüz hesaba katılmaz.

const RADIUS_M = 564;
const METERS_PER_DEGREE = 111320;

/** Bu sayıda ve üstünde renk en sıcak ucundadır (DESIGN.md: 1 km²'de 20'den fazla gözlem "kritik"). */
const MAX_COUNT = 21;
/** Tek gözlemin ısısı: haritada mavi/camgöbeği görünür. */
const MIN_HEAT = 0.36;

type LatLng = { latitude: number; longitude: number };

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

function isNear(a: LatLng, b: LatLng): boolean {
  const dy = (a.latitude - b.latitude) * METERS_PER_DEGREE;
  const dx =
    (a.longitude - b.longitude) * METERS_PER_DEGREE * Math.cos(toRadians((a.latitude + b.latitude) / 2));
  return dx * dx + dy * dy <= RADIUS_M * RADIUS_M;
}

/** Her nokta için aynı sırayla ısı döner: tek gözlem MIN_HEAT, 21 ve üzeri 1. */
export function densityHeat(points: LatLng[]): number[] {
  // Boylam derecesi kutuplara doğru kısalır; hücre, en uçtaki enlemde bile yarıçaptan dar olmamalı.
  const maxLat = points.reduce((max, point) => Math.max(max, Math.abs(point.latitude)), 0);
  const latCell = RADIUS_M / METERS_PER_DEGREE;
  const lngCell = latCell / Math.max(Math.cos(toRadians(maxLat + latCell)), 0.01);
  const rowOf = (point: LatLng) => Math.floor(point.latitude / latCell);
  const columnOf = (point: LatLng) => Math.floor(point.longitude / lngCell);
  const cellKey = (row: number, column: number) => row * 1_000_000 + column;

  const grid = new Map<number, LatLng[]>();
  for (const point of points) {
    const key = cellKey(rowOf(point), columnOf(point));
    const cell = grid.get(key);
    if (cell) cell.push(point);
    else grid.set(key, [point]);
  }

  const countNear = (point: LatLng): number => {
    let count = 0;
    for (let row = rowOf(point) - 1; row <= rowOf(point) + 1; row++) {
      for (let column = columnOf(point) - 1; column <= columnOf(point) + 1; column++) {
        for (const other of grid.get(cellKey(row, column)) ?? []) {
          // En sıcak renge ulaşınca durulur; aynı yerdeki binlerce kayıt yavaşlatmaz.
          if (isNear(point, other) && ++count === MAX_COUNT) return count;
        }
      }
    }
    return count;
  };

  return points.map(
    (point) => MIN_HEAT + (1 - MIN_HEAT) * (Math.log(countNear(point)) / Math.log(MAX_COUNT)),
  );
}
