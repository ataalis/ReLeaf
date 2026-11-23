import { Link } from "expo-router";
import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Text } from "react-native";
import { ApiError } from "@/api/client";
import { getUserEvents, ReleafEvent } from "@/api/events";
import { getMyObservations, Observation } from "@/api/observations";
import { useAuth } from "@/auth/AuthContext";
import { SIGN_IN_REQUIRED } from "@/auth/messages";
import { AppScreen, Card, Notice, PrimaryButton, formatWhen } from "@/components/ui";
import { colors } from "@/theme";

export default function ProfileScreen() {
  const { status, user, logout } = useAuth();
  const [observations, setObservations] = useState<Observation[]>([]);
  const [events, setEvents] = useState<ReleafEvent[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) {
      setObservations([]);
      setEvents([]);
      return;
    }
    setError(null);
    try {
      const [mine, joined] = await Promise.all([getMyObservations(), getUserEvents(user.userId)]);
      setObservations(mine);
      setEvents(joined);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Geçmiş alınamadı.");
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      if (status === "loading") {
        return;
      }
      load();
    }, [load, status]),
  );

  return (
    <AppScreen title="Profil" subtitle="Giriş isteğe bağlı">
      {status !== "signedIn" || !user ? (
        <Card>
          <Notice text={SIGN_IN_REQUIRED} />
          <Text style={{ color: colors.muted }}>
            Gözlem geçmişi JWT ister. Etkinlik geçmişi, girişteki kullanıcı numarasıyla okunur.
          </Text>
          <Link href="/login" style={{ color: colors.green, fontWeight: "700" }}>
            Giriş yap
          </Link>
          <Link href="/register" style={{ color: colors.green, fontWeight: "700" }}>
            Kayıt ol
          </Link>
        </Card>
      ) : (
        <Card>
          <Text style={{ color: colors.green, fontSize: 20, fontWeight: "700" }}>
            {user.name} {user.surname}
          </Text>
          <Text style={{ color: colors.text }}>{user.email}</Text>
          <PrimaryButton title="Çıkış yap" onPress={() => logout()} />
        </Card>
      )}
      {error ? <Notice text={error} /> : null}
      <Text style={{ color: colors.green, fontWeight: "700" }}>Gözlem geçmişi</Text>
      {observations.map((item) => (
        <Card key={item.observationId}>
          <Text style={{ color: colors.text }}>#{item.observationId}</Text>
          <Text style={{ color: colors.muted }}>{item.analysisStatus}</Text>
          <Text style={{ color: colors.muted }}>{formatWhen(item.capturedAt)}</Text>
        </Card>
      ))}
      {user && observations.length === 0 ? <Text style={{ color: colors.muted }}>Gözlem yok.</Text> : null}
      <Text style={{ color: colors.green, fontWeight: "700" }}>Etkinlik geçmişi</Text>
      {events.map((item) => (
        <Card key={item.eventId}>
          <Text style={{ color: colors.text }}>{item.title}</Text>
          <Text style={{ color: colors.muted }}>{formatWhen(item.eventDate)}</Text>
        </Card>
      ))}
      {user && events.length === 0 ? <Text style={{ color: colors.muted }}>Katıldığın etkinlik yok.</Text> : null}
    </AppScreen>
  );
}
