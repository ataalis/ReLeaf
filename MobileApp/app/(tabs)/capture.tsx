import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { useState } from "react";
import { Image, Pressable, Text } from "react-native";
import { ApiError } from "@/api/client";
import { createObservation } from "@/api/observations";
import { getUpcomingEvents, ReleafEvent } from "@/api/events";
import { useAuth } from "@/auth/AuthContext";
import { SIGN_IN_REQUIRED } from "@/auth/messages";
import { AppScreen, Card, Notice, PrimaryButton } from "@/components/ui";
import { colors } from "@/theme";

export default function CaptureScreen() {
  const { status } = useAuth();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [events, setEvents] = useState<ReleafEvent[]>([]);
  const [eventId, setEventId] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function takePhoto() {
    setError(null);
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setError("Kamera izni verilmedi.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
      setMessage(null);
    }
  }

  async function readLocation() {
    setError(null);
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) {
      setError("Konum izni verilmedi.");
      return;
    }
    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    setLatitude(position.coords.latitude);
    setLongitude(position.coords.longitude);
    setAccuracy(position.coords.accuracy);
  }

  async function loadEvents() {
    setError(null);
    try {
      setEvents(await getUpcomingEvents());
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Etkinlikler alınamadı.");
    }
  }

  async function submit() {
    setError(null);
    setMessage(null);
    if (status !== "signedIn") {
      setError(SIGN_IN_REQUIRED);
      return;
    }
    if (!photoUri || latitude == null || longitude == null) {
      setError("Fotoğraf ve konum gerekli.");
      return;
    }
    setPending(true);
    try {
      const created = await createObservation({
        uri: photoUri,
        latitude,
        longitude,
        accuracyMeters: accuracy,
        capturedAt: new Date().toISOString(),
        eventId,
      });
      setMessage(`Gözlem kaydedildi. Durum: ${created.analysisStatus}`);
      setPhotoUri(null);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Gözlem kaydedilemedi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AppScreen title="Çekim" subtitle="Fotoğraf, konum ve gözlem kaydı">
      {error ? <Notice text={error} /> : null}
      {message ? <Notice text={message} /> : null}
      <Card>
        <PrimaryButton title="Fotoğraf çek" onPress={takePhoto} />
        <PrimaryButton title="Konumu al" onPress={readLocation} />
        {photoUri ? (
          <Image source={{ uri: photoUri }} style={{ width: "100%", height: 220, borderRadius: 12 }} />
        ) : (
          <Text style={{ color: colors.muted }}>Henüz fotoğraf yok.</Text>
        )}
        <Text style={{ color: colors.text }}>
          {latitude == null || longitude == null
            ? "Konum bekleniyor"
            : `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`}
        </Text>
        {accuracy != null ? <Text style={{ color: colors.muted }}>Doğruluk: {Math.round(accuracy)} m</Text> : null}
      </Card>
      <PrimaryButton title="Yaklaşan etkinlikleri listele" onPress={loadEvents} />
      {events.map((item) => (
        <Pressable key={item.eventId} onPress={() => setEventId(item.eventId)}>
          <Card>
            <Text style={{ color: eventId === item.eventId ? colors.green : colors.text, fontWeight: "700" }}>
              {item.title}
            </Text>
            <Text style={{ color: colors.muted }}>
              {eventId === item.eventId ? "Bu gözleme bağlanacak" : "Seçmek için dokun"}
            </Text>
          </Card>
        </Pressable>
      ))}
      <PrimaryButton title={pending ? "Kaydediliyor" : "Gözlemi kaydet"} onPress={submit} disabled={pending} />
    </AppScreen>
  );
}
