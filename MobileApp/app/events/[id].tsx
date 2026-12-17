import { useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Text } from "react-native";
import { ApiError } from "@/api/client";
import {
  getEvent,
  getEventParticipants,
  joinEvent,
  leaveEvent,
  Participant,
  isUpcoming, ReleafEvent,
} from "@/api/events";
import { useAuth } from "@/auth/AuthContext";
import { SIGN_IN_REQUIRED } from "@/auth/messages";
import { AppScreen, Card, Notice, PrimaryButton, formatWhen } from "@/components/ui";
import { colors } from "@/theme";

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const eventId = Number(id);
  const { status, user } = useAuth();
  const [event, setEvent] = useState<ReleafEvent | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const load = useCallback(async () => {
    if (!Number.isFinite(eventId)) {
      setError("Etkinlik numarası geçersiz.");
      return;
    }
    setError(null);
    try {
      const [detail, people] = await Promise.all([getEvent(eventId), getEventParticipants(eventId)]);
      setEvent(detail);
      setParticipants(people);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Etkinlik alınamadı.");
    }
  }, [eventId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const joined = user != null && participants.some((person) => person.userId === user.userId);

  async function onJoin() {
    setInfo(null);
    setError(null);
    if (status !== "signedIn") {
      setInfo(SIGN_IN_REQUIRED);
      return;
    }
    setPending(true);
    try {
      const result = await joinEvent(eventId);
      setInfo(result.message);
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Katılım tamamlanamadı.");
    } finally {
      setPending(false);
    }
  }

  async function onLeave() {
    setInfo(null);
    setError(null);
    if (status !== "signedIn") {
      setInfo(SIGN_IN_REQUIRED);
      return;
    }
    setPending(true);
    try {
      const result = await leaveEvent(eventId);
      setInfo(result.message);
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Ayrılma tamamlanamadı.");
    } finally {
      setPending(false);
    }
  }

  return (
    <AppScreen title={event?.title ?? "Etkinlik"}>
      {error ? <Notice text={error} /> : null}
      {info ? <Notice text={info} /> : null}
      {event ? (
        <Card>
          <Text style={{ color: colors.text }}>{formatWhen(event.eventDate)}</Text>
          <Text style={{ color: colors.muted }}>{event.location}</Text>
          <Text style={{ color: colors.text, lineHeight: 22 }}>{event.description}</Text>
          <Text style={{ color: colors.muted }}>
            {event.latitude.toFixed(5)}, {event.longitude.toFixed(5)}
          </Text>
        </Card>
      ) : null}
      <PrimaryButton
        title={pending ? "İşleniyor" : joined ? "Etkinlikten ayrıl" : "Etkinliğe katıl"}
        onPress={joined ? onLeave : onJoin}
        disabled={pending || event == null || !isUpcoming(event)}
      />
      {event != null && !isUpcoming(event) ? (
        <Notice
          text={event.isCompleted ? "Bu etkinlik tamamlandı." : "Etkinliğin başlama saati geçti, katılım kapandı."}
        />
      ) : null}
      <Text style={{ color: colors.green, fontWeight: "700" }}>Katılımcılar</Text>
      {participants.map((person) => (
        <Card key={person.userId}>
          <Text style={{ color: colors.text }}>
            {person.name} {person.surname}
          </Text>
        </Card>
      ))}
      {participants.length === 0 ? <Text style={{ color: colors.muted }}>Katılımcı yok.</Text> : null}
    </AppScreen>
  );
}
