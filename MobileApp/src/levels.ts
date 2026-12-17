// Puana göre gönüllü seviyesi. Web'deki LevelProgress ile aynı eşikler; her etkinlik 100 puan getirir.
export const LEVELS = [
  { name: "Tohum", min: 0 },
  { name: "Filiz", min: 100 },
  { name: "Fidan", min: 300 },
  { name: "Ağaç", min: 600 },
  { name: "Orman", min: 1000 },
  { name: "Orman koruyucusu", min: 2000 },
];

export function getLevel(points: number) {
  let index = 0;
  LEVELS.forEach((level, i) => {
    if (points >= level.min) {
      index = i;
    }
  });
  const current = LEVELS[index];
  const next = LEVELS[index + 1] ?? null;
  const ratio = next ? (points - current.min) / (next.min - current.min) : 1;
  return { current, next, ratio: Math.max(0, Math.min(1, ratio)) };
}

