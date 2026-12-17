import L from 'leaflet';

// Projeye ait SVG işaretçiler: damla şeklinde pin, içinde etkinlik türünü anlatan beyaz simge.
// Harici sitelerden ikon çekilmez, ağ isteği de yapılmaz.

// Pinin içindeki simgeler (32x42 pin üzerinde, merkez yaklaşık 16,16)
const leafGlyph = (color) => `
    <path d="M10 22A9 9 0 0 1 22 10A9 9 0 0 1 10 22Z" fill="#fff"/>
    <path d="M11.5 20.5L20.5 11.5" stroke="${color}" stroke-width="1.4" stroke-linecap="round"/>`;

// Ağaç: yuvarlak tepe ve gövde
const treeGlyph = () => `
    <circle cx="16" cy="11.5" r="4.5" fill="#fff"/>
    <circle cx="12.2" cy="15" r="3.8" fill="#fff"/>
    <circle cx="19.8" cy="15" r="3.8" fill="#fff"/>
    <rect x="14.8" y="16" width="2.4" height="7.5" rx="1" fill="#fff"/>`;

// Çöp kutusu: kapak, tutamak ve çizgili gövde
const trashGlyph = (color) => `
    <rect x="13.5" y="7.6" width="5" height="2.2" rx="1" fill="#fff"/>
    <rect x="9.5" y="9.6" width="13" height="2.4" rx="1.2" fill="#fff"/>
    <path d="M11 13.2h10l-1 10a1.3 1.3 0 0 1-1.3 1.1h-5.4a1.3 1.3 0 0 1-1.3-1.1z" fill="#fff"/>
    <path d="M14 15.5v6.5M18 15.5v6.5" stroke="${color}" stroke-width="1.2" stroke-linecap="round"/>`;

// Mezuniyet kepi: kare tepe, başlık ve püskül
const capGlyph = () => `
    <path d="M16 8.5L26 13.2L16 17.9L6 13.2Z" fill="#fff"/>
    <path d="M10.5 15.6v4c0 1.7 2.5 3.2 5.5 3.2s5.5-1.5 5.5-3.2v-4L16 18.2z" fill="#fff"/>
    <path d="M24.2 14.2v5.3" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>
    <circle cx="24.2" cy="20.2" r="1.1" fill="#fff"/>`;

// Kıyı ve su: üst üste üç dalga
const waveGlyph = () => `
    <path d="M8 11.5q2-2 4 0t4 0t4 0t4 0M8 16q2-2 4 0t4 0t4 0t4 0M8 20.5q2-2 4 0t4 0t4 0t4 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;

const pinSvg = (color, width, height, glyph) => `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 42" width="${width}" height="${height}" aria-hidden="true">
    <path d="M16 0C7.2 0 0 7.2 0 16c0 12 16 26 16 26s16-14 16-26C32 7.2 24.8 0 16 0z" fill="${color}"/>
    <path d="M16 2.5C8.5 2.5 2.5 8.5 2.5 16" stroke="#fff" stroke-opacity="0.25" stroke-width="1.5" fill="none" stroke-linecap="round"/>
    ${glyph(color)}
  </svg>`;

const createPinIcon = (color, width, height, glyph = leafGlyph, extraClass = '') =>
  L.divIcon({
    html: pinSvg(color, width, height, glyph),
    className: `releaf-pin ${extraClass}`.trim(),
    iconSize: [width, height],
    iconAnchor: [width / 2, height],
    popupAnchor: [0, -height + 4],
  });

// DESIGN.md harita tokenları
const MAP_PIN_EVENT = '#2D6A4F'; // map-pin-event (forest-700)
const MAP_PIN_SELECTION = '#C27C0E'; // map-pin-selection (amber)

// Etkinlik işaretçisi
export const eventIcon = createPinIcon(MAP_PIN_EVENT, 32, 42);

// Etkinlik türüne göre işaretçiler; bilinmeyen türler ve "diğer" yapraklı pini kullanır
const TYPE_GLYPHS = {
  agaclandirma: treeGlyph,
  temizlik: trashGlyph,
  egitim: capGlyph,
  kiyi: waveGlyph,
};

const buildTypeIcons = (extraClass) =>
  Object.fromEntries(
    Object.entries(TYPE_GLYPHS).map(([type, glyph]) => [type, createPinIcon(MAP_PIN_EVENT, 32, 42, glyph, extraClass)])
  );

const eventTypeIcons = buildTypeIcons('');
// Yakında (3 gün içinde) başlayacak etkinlikler: pinin altında nabız gibi atan halka
const soonEventTypeIcons = buildTypeIcons('releaf-pin-soon');
const soonEventIcon = createPinIcon(MAP_PIN_EVENT, 32, 42, leafGlyph, 'releaf-pin-soon');

export const getEventIcon = (eventType, { soon = false } = {}) =>
  soon ? soonEventTypeIcons[eventType] || soonEventIcon : eventTypeIcons[eventType] || eventIcon;

const SOON_MS = 3 * 24 * 60 * 60 * 1000;

// Etkinlik tamamlanmamış ve önümüzdeki 3 gün içindeyse true
export const isEventSoon = (event) => {
  if (!event || event.isCompleted || !event.eventDate) return false;
  const diff = new Date(event.eventDate).getTime() - Date.now();
  return diff >= 0 && diff <= SOON_MS;
};

// Etkinlik detay sayfasındaki harita: içinde simge olmayan düz pin
export const plainEventIcon = createPinIcon(MAP_PIN_EVENT, 32, 42, () => '');

// Haritada seçilen yeni konum (%25 büyük ve amber, etkinliklerden ayırt edilsin)
export const selectionIcon = createPinIcon(MAP_PIN_SELECTION, 40, 52);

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
