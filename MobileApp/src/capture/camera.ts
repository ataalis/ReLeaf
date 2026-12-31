import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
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

// Sunucu en fazla 5 MB kabul eder; tam boyutlu kamera fotoğrafı bunu aşar. Uzun kenar 1600 px'e
// indirilir (~300-600 KB): analiz için yeterli, yavaş ağda da hızlı gider.
const MAX_EDGE = 1600;

async function shrink(photo: CapturedPhoto | null, asset?: ImagePicker.ImagePickerAsset): Promise<CapturedPhoto | null> {
  if (!photo || !asset) return photo;
  const context = ImageManipulator.manipulate(photo.uri);
  if (Math.max(asset.width, asset.height) > MAX_EDGE) {
    context.resize(asset.width >= asset.height ? { width: MAX_EDGE } : { height: MAX_EDGE });
  }
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ compress: 0.7, format: SaveFormat.JPEG });
  return { ...photo, uri: saved.uri };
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
    const photo = await shrink(toPhoto(result), result.assets?.[0]);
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
    return await shrink(toPhoto(pending), pending.assets?.[0]);
  } catch {
    return null;
  }
}

// Etkinlik fotoğrafı galeriden, kırpılmadan seçilir. Sistem seçicisi izin istemez.
export async function pickPhoto(): Promise<CameraResult> {
  try {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.7 });
    const photo = await shrink(toPhoto(result), result.assets?.[0]);
    return photo ? { kind: "ok", photo } : { kind: "cancelled" };
  } catch {
    return { kind: "error" };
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
