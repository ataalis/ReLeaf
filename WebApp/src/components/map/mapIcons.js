import L from 'leaflet';

// Projeye ait SVG işaretçiler: içinde yaprak olan damla şeklinde pin.
// Harici sitelerden ikon çekilmez, ağ isteği de yapılmaz.
const pinSvg = (color, width, height) => `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 42" width="${width}" height="${height}" aria-hidden="true">
    <path d="M16 0C7.2 0 0 7.2 0 16c0 12 16 26 16 26s16-14 16-26C32 7.2 24.8 0 16 0z" fill="${color}"/>
    <path d="M16 2.5C8.5 2.5 2.5 8.5 2.5 16" stroke="#fff" stroke-opacity="0.25" stroke-width="1.5" fill="none" stroke-linecap="round"/>
    <path d="M10 22A9 9 0 0 1 22 10A9 9 0 0 1 10 22Z" fill="#fff"/>
    <path d="M11.5 20.5L20.5 11.5" stroke="${color}" stroke-width="1.4" stroke-linecap="round"/>
  </svg>`;

const createPinIcon = (color, width, height) =>
  L.divIcon({
    html: pinSvg(color, width, height),
    className: 'releaf-pin',
    iconSize: [width, height],
    iconAnchor: [width / 2, height],
    popupAnchor: [0, -height + 4],
  });

// Etkinlik işaretçisi (reLeaf yeşili)
export const eventIcon = createPinIcon('#16a34a', 32, 42);

// Haritada seçilen yeni konum (daha büyük ve turuncu, etkinliklerden ayırt edilsin)
export const selectionIcon = createPinIcon('#d97706', 40, 52);

// Yakın etkinlikleri toplayan sayılı balon
export const createClusterIcon = (cluster) => {
  const count = cluster.getChildCount();
  const size = count < 10 ? 36 : count < 50 ? 44 : 52;
  return L.divIcon({
    html: `<div>${count}</div>`,
    className: 'releaf-cluster',
    iconSize: [size, size],
  });
};
