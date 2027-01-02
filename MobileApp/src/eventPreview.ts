import { EventSummary } from "@/api/events";

// Dokunulan kartın bilgileri: detay sayfası, tam bilgi gelene kadar bunlarla hemen açılır.
let last: EventSummary | null = null;

export function keepEventPreview(event: EventSummary): void {
  last = event;
}

export function getEventPreview(eventId: number): EventSummary | null {
  return last?.eventId === eventId ? last : null;
}
