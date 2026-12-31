import * as SecureStore from "expo-secure-store";

// Gizli bilgi değil; yalnızca bir kelimelik tercih için ayrı bir depolama paketi eklenmedi.
const EVENTS_LAYOUT_KEY = "releaf.eventsLayout";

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
