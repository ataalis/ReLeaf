import { apiRequest, apiUpload } from "@/api/client";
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
  onProgress: (ratio: number) => void;
}): Promise<Observation> {
  const fields: Record<string, string> = {
    latitude: String(input.latitude),
    longitude: String(input.longitude),
    capturedAt: input.capturedAt,
    wasteAmount: String(input.wasteAmount),
  };
  if (input.accuracyMeters != null) fields.accuracyMeters = String(input.accuracyMeters);
  if (input.eventId != null) fields.eventId = String(input.eventId);
  return apiUpload<Observation>("/api/observations", input.uri, fields, input.onProgress);
}
