import { File } from "expo-file-system";
import { apiFormRequest, apiRequest } from "@/api/client";
import { getApiUrl } from "@/config/env";

/** Bildirenin seçtiği kirlilik miktarı */
export type WasteAmount = 1 | 2 | 3;

export const WASTE_AMOUNT_LABEL: Record<WasteAmount, string> = { 1: "Az", 2: "Orta", 3: "Çok" };

export type Observation = {
  observationId: number;
  userId: number;
  eventId: number | null;
  filePath: string;
  mediaType: string;
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  /** Eski kayıtlarda null */
  wasteAmount: WasteAmount | null;
  capturedAt: string;
  uploadedAt: string;
  analysisStatus: string;
};

// Analiz durumunun Türkçe karşılığı. Analiz sonucu kesin tanım değildir.
const OBSERVATION_STATUS_LABEL: Record<string, string> = {
  Pending: "Analiz bekleniyor",
  Completed: "Analiz tamamlandı",
  Failed: "Analiz yapılamadı",
};

export function observationStatusLabel(status: string): string {
  return OBSERVATION_STATUS_LABEL[status] ?? status;
}

export function observationImageUrl(filePath: string): string {
  if (filePath.startsWith("http")) {
    return filePath;
  }
  return `${getApiUrl()}${filePath.startsWith("/") ? filePath : `/${filePath}`}`;
}

export function getObservations(): Promise<Observation[]> {
  return apiRequest<Observation[]>("/api/observations", { auth: true });
}

export function getMyObservations(): Promise<Observation[]> {
  return apiRequest<Observation[]>("/api/observations/mine", { auth: true });
}

export function createObservation(input: {
  uri: string;
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  capturedAt: string;
  eventId: number | null;
  wasteAmount: WasteAmount;
}): Promise<Observation> {
  const form = new FormData();
  // SDK 58'in fetch'i { uri, name, type } nesnesini göndermiyor; Expo'nun File sınıfı gerekiyor.
  form.append("file", new File(input.uri));
  form.append("latitude", String(input.latitude));
  form.append("longitude", String(input.longitude));
  form.append("capturedAt", input.capturedAt);
  form.append("wasteAmount", String(input.wasteAmount));
  if (input.accuracyMeters != null) {
    form.append("accuracyMeters", String(input.accuracyMeters));
  }
  if (input.eventId != null) {
    form.append("eventId", String(input.eventId));
  }
  return apiFormRequest<Observation>("/api/observations", form, true);
}
