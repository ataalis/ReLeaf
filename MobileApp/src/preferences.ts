import * as SecureStore from "expo-secure-store";

// Gizli bilgi değil; yalnızca bir kelimelik tercih için ayrı bir depolama paketi eklenmedi.
const EVENTS_LAYOUT_KEY = "releaf.eventsLayout";

// Karşılama ekranı geçildi: giriş yapıldı ya da misafir olarak devam edildi
const ENTERED_KEY = "releaf.entered";

export async function loadEntered(): Promise<boolean> {
  return (await SecureStore.getItemAsync(ENTERED_KEY).catch(() => null)) === "1";
}

/** Kaydedilemezse karşılama ekranı bir sonraki açılışta yeniden görünür. */
export function saveEntered(entered: boolean): void {
  (entered ? SecureStore.setItemAsync(ENTERED_KEY, "1") : SecureStore.deleteItemAsync(ENTERED_KEY)).catch(() => undefined);
}

export type EventsLayout = "list" | "grid";

export async function loadEventsLayout(): Promise<EventsLayout> {
  try {
    return (await SecureStore.getItemAsync(EVENTS_LAYOUT_KEY)) === "grid" ? "grid" : "list";
  } catch {
    return "list";
  }
}

/** Kaydedilemezse seçim uygulama kapanana kadar geçerli olur. */
export function saveEventsLayout(layout: EventsLayout): void {
  SecureStore.setItemAsync(EVENTS_LAYOUT_KEY, layout).catch(() => undefined);
}
