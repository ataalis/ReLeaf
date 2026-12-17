import * as Location from "expo-location";

export type LocationFix = { latitude: number; longitude: number; accuracy: number | null };

export type LocationResult =
  | { kind: "ok"; fix: LocationFix }
  | { kind: "denied"; canAskAgain: boolean }
  | { kind: "unavailable" };

const DEFAULT_TIMEOUT_MS = 15000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(null), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/**
 * Konum izni kamera izninden bağımsız istenir. Hiçbir durumda uydurma koordinat (0,0 vb.) dönmez:
 * izin yoksa "denied", servis kapalıysa / zaman aşımı / hata varsa "unavailable" döner.
 */
export async function getCurrentLocation(timeoutMs = DEFAULT_TIMEOUT_MS): Promise<LocationResult> {
  try {
    let permission = await Location.getForegroundPermissionsAsync();
    if (!permission.granted && permission.canAskAgain) {
      permission = await Location.requestForegroundPermissionsAsync();
    }
    if (!permission.granted) {
      return { kind: "denied", canAskAgain: permission.canAskAgain };
    }

    if (!(await Location.hasServicesEnabledAsync())) {
      return { kind: "unavailable" };
    }

    const position = await withTimeout(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      timeoutMs,
    );
    if (!position) {
      return { kind: "unavailable" };
    }

    const { latitude, longitude, accuracy } = position.coords;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return { kind: "unavailable" };
    }
    return { kind: "ok", fix: { latitude, longitude, accuracy: accuracy ?? null } };
  } catch {
    // Teknik hata ayrıntısı arayüze taşınmaz.
    return { kind: "unavailable" };
  }
}
