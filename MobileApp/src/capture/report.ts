import { ApiError } from "@/api/client";
import { createObservation, Observation, WasteAmount } from "@/api/observations";
import { LocationFix } from "@/capture/location";

export type SubmitResult =
  | { kind: "ok"; observation: Observation }
  | { kind: "auth" }
  | { kind: "network" }
  | { kind: "rejected"; message: string };

/**
 * Mevcut POST /api/observations entegrasyonunu kullanır. Sunucu konumu zorunlu tuttuğu için
 * çağıran taraf yalnızca gerçek bir konumla gönderim yapar; burada başarı asla taklit edilmez.
 */
export async function submitReport(input: {
  uri: string;
  capturedAt: string;
  location: LocationFix;
  eventId: number | null;
  wasteAmount: WasteAmount;
  onProgress: (ratio: number) => void;
}): Promise<SubmitResult> {
  try {
    const observation = await createObservation({
      uri: input.uri,
      latitude: input.location.latitude,
      longitude: input.location.longitude,
      accuracyMeters: input.location.accuracy,
      capturedAt: input.capturedAt,
      eventId: input.eventId,
      wasteAmount: input.wasteAmount,
      onProgress: input.onProgress,
    });
    return { kind: "ok", observation };
  } catch (caught) {
    if (caught instanceof ApiError) {
      if (caught.status === 0) {
        return { kind: "network" };
      }
      if (caught.status === 401) {
        return { kind: "auth" };
      }
      return { kind: "rejected", message: caught.message };
    }
    return { kind: "network" };
  }
}
