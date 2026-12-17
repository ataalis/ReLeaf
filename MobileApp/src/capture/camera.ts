import * as ImagePicker from "expo-image-picker";

export type CapturedPhoto = { uri: string; capturedAt: string };

export type CameraResult =
  | { kind: "ok"; photo: CapturedPhoto }
  | { kind: "cancelled" }
  | { kind: "denied"; canAskAgain: boolean }
  | { kind: "error" };

function toPhoto(result: ImagePicker.ImagePickerResult): CapturedPhoto | null {
  if (result.canceled || !result.assets?.[0]) {
    return null;
  }
  // Çekim zamanı, fotoğraf çekildiği an kaydedilir (gönderim anı değil).
  return { uri: result.assets[0].uri, capturedAt: new Date().toISOString() };
}

// Kamera izni konum izninden bağımsızdır.
export async function capturePhoto(): Promise<CameraResult> {
  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      return { kind: "denied", canAskAgain: permission.canAskAgain };
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      quality: 0.7,
    });
    const photo = toPhoto(result);
    return photo ? { kind: "ok", photo } : { kind: "cancelled" };
  } catch {
    return { kind: "error" };
  }
}

/**
 * Android, kamera açıkken uygulama etkinliğini kapatabilir; bu durumda çekilen fotoğraf
 * kaybolmasın diye bekleyen sonuç geri alınır.
 */
export async function recoverPendingPhoto(): Promise<CapturedPhoto | null> {
  try {
    const pending = await ImagePicker.getPendingResultAsync();
    if (!pending || !("canceled" in pending)) {
      return null;
    }
    return toPhoto(pending);
  } catch {
    return null;
  }
}

// Profil fotoğrafı galeriden, kare kırpılarak seçilir.
export async function pickProfilePhoto(): Promise<CameraResult> {
  try {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return { kind: "denied", canAskAgain: permission.canAskAgain };
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    const photo = toPhoto(result);
    return photo ? { kind: "ok", photo } : { kind: "cancelled" };
  } catch {
    return { kind: "error" };
  }
}
