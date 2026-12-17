import { TextStyle, ViewStyle } from "react-native";

// Merkezi renk paleti. Eski anahtarlar (green, greenSoft, card, text, muted, line, danger, notice)
// mevcut ekranlar bozulmasın diye korunur.
export const colors = {
  background: "#F5F7F6",
  surface: "#EEF2EF",
  card: "#FFFFFF",

  green: "#1F6B45",
  greenSoft: "#3D8B5F",
  greenTint: "#E6F2EA",
  greenDark: "#144D31",

  text: "#15231C",
  muted: "#64736B",
  subtle: "#94A39A",
  line: "#E1E8E3",

  danger: "#B42318",
  dangerTint: "#FDECEA",
  notice: "#FFF5E1",
  noticeText: "#7A4B00",
  successTint: "#E6F2EA",

  observation: "#C2700E",
  white: "#FFFFFF",
};

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  screen: 20,
  card: 16,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
};

export const type = {
  display: { fontSize: 26, lineHeight: 32, fontWeight: "700", color: colors.text, letterSpacing: -0.3 },
  title: { fontSize: 20, lineHeight: 26, fontWeight: "700", color: colors.text },
  heading: { fontSize: 17, lineHeight: 22, fontWeight: "600", color: colors.text },
  body: { fontSize: 15, lineHeight: 21, color: colors.text },
  caption: { fontSize: 13, lineHeight: 18, color: colors.muted },
  label: { fontSize: 12, lineHeight: 16, fontWeight: "600", color: colors.muted, letterSpacing: 0.3 },
} satisfies Record<string, TextStyle>;

export const shadow = {
  card: {
    shadowColor: "#0F2A1C",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
} satisfies Record<string, ViewStyle>;
