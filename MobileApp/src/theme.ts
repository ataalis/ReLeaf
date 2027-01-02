import { TextStyle } from "react-native";

// Merkezi tasarım değerleri. Değerlerin kaynağı kökteki DESIGN.md; yanlarında oradaki rol adı yazar.
export const colors = {
  background: "#F3F6F3", // canvas
  surface: "#EEF1EF", // surface-muted
  card: "#FFFFFF", // surface
  skeleton: "#E1E7E3", // skeleton

  green: "#1B4332", // primary
  greenSoft: "#2D6A4F", // link, success
  greenTint: "#E5F0E8", // primary-soft, success-bg
  greenDark: "#10291E", // primary-pressed

  text: "#1C2822", // ink
  muted: "#5E6E66", // ink-muted
  subtle: "#8A9790", // ink-subtle: yalnızca placeholder, devre dışı ve süs ikonları
  line: "#D7E2DA", // line
  lineStrong: "#B9C8BE", // line-strong

  danger: "#A63D3D", // danger
  dangerTint: "#FDF1EF", // danger-bg
  warning: "#7A4A12", // warning
  notice: "#F4EDE3", // notice-bg

  observation: "#C27C0E", // warning-accent
  scrim: "rgba(16, 41, 30, 0.7)", // surface-inverse/70: fotoğraf üstündeki etiketler
  clusterHalo: "rgba(27, 67, 50, 0.25)", // map-cluster-halo
  white: "#FFFFFF",
};

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  screen: 16,
  card: 14,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
};

export const shadow = {
  raised: "0 4px 12px rgba(16, 41, 30, 0.10)", // harita üstünde yüzen kontroller
  overlay: "0 12px 32px rgba(16, 41, 30, 0.18)", // harita detay kartı
};

// Etkinlik türü etiketi (event-*, event-*-bg)
export const eventTypeColors = {
  temizlik: { fg: "#1E5A63", bg: "#E3F0F2" },
  kiyi: { fg: "#23466E", bg: "#E6EDF5" },
  agaclandirma: { fg: "#1B4332", bg: "#E5F0E8" },
  egitim: { fg: "#5B3A6B", bg: "#F1EAF4" },
  diger: { fg: "#3E4A44", bg: "#EEF1EF" },
};

// Isı katmanı: gözlem yoğunluğu azdan (0) çoğa (1)
export const heatColors = [
  { at: 0, color: "#3B3BE8" },
  { at: 0.18, color: "#2F6BFF" },
  { at: 0.36, color: "#19D3E6" },
  { at: 0.56, color: "#2FE36B" },
  { at: 0.74, color: "#F7EC2E" },
  { at: 0.88, color: "#FF9A1F" },
  { at: 1, color: "#E8201A" },
];

// Ağırlık fontWeight ile değil dosya adıyla verilir; yoksa Android kalınlığı kendisi uydurur.
export const font = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
};

export const type = {
  display: { fontSize: 28, lineHeight: 34, fontFamily: font.bold, color: colors.green, letterSpacing: -0.3 },
  title: { fontSize: 20, lineHeight: 26, fontFamily: font.semibold, color: colors.text },
  heading: { fontSize: 16, lineHeight: 22, fontFamily: font.semibold, color: colors.text },
  body: { fontSize: 15, lineHeight: 22, fontFamily: font.regular, color: colors.text },
  caption: { fontSize: 13, lineHeight: 18, fontFamily: font.regular, color: colors.muted },
  label: { fontSize: 13, lineHeight: 17, fontFamily: font.semibold, color: colors.muted },
} satisfies Record<string, TextStyle>;
