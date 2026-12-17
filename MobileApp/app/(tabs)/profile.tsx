import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { ActivityIndicator, Image, Pressable, Text, View } from "react-native";
import { ApiError } from "@/api/client";
import { getUserEvents, ReleafEvent } from "@/api/events";
import { getMyObservations, Observation, OBSERVATION_STATUS_LABEL, observationImageUrl } from "@/api/observations";
import { getUserBadges, getUserPoints, getUserProfile, uploadProfileImage, UserBadge, UserProfile } from "@/api/users";
import { useAuth } from "@/auth/AuthContext";
import { SIGN_IN_REQUIRED } from "@/auth/messages";
import { pickProfilePhoto } from "@/capture/camera";
import { FadeInUp } from "@/components/motion";
import {
  AppScreen,
  Card,
  EmptyState,
  Icon,
  IconName,
  LoadingState,
  Notice,
  PrimaryButton,
  SectionHeader,
  StatTile,
  formatWhen,
} from "@/components/ui";
import { getLevel } from "@/levels";
import { colors, radius, space, type } from "@/theme";

type Activity = {
  key: string;
  icon: IconName;
  title: string;
  when: string;
  detail: string;
  imageUrl?: string;
  onPress?: () => void;
};

export default function ProfileScreen() {
  const router = useRouter();
  const { status, user, logout } = useAuth();
  const [observations, setObservations] = useState<Observation[]>([]);
  const [events, setEvents] = useState<ReleafEvent[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [badges, setBadges] = useState<UserBadge[]>([]);
  const [points, setPoints] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [photoMessage, setPhotoMessage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    if (!user) {
      setObservations([]);
      setEvents([]);
      setProfile(null);
      setBadges([]);
      setPoints(0);
      setLoaded(false);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const [mine, joined] = await Promise.all([getMyObservations(), getUserEvents(user.userId)]);
      setObservations(mine);
      setEvents(joined);
      setLoaded(true);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Geçmiş alınamadı.");
    } finally {
      setLoading(false);
    }
    // Profil ayrıntıları, rozetler ve puan alınamazsa ekran yine çalışır.
    const [profileResult, badgesResult, pointsResult] = await Promise.allSettled([
      getUserProfile(user.userId),
      getUserBadges(user.userId),
      getUserPoints(user.userId),
    ]);
    if (profileResult.status === "fulfilled") setProfile(profileResult.value);
    if (badgesResult.status === "fulfilled") setBadges(badgesResult.value);
    if (pointsResult.status === "fulfilled") setPoints(pointsResult.value);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      if (status === "loading") {
        return;
      }
      load();
    }, [load, status]),
  );

  const changePhoto = useCallback(async () => {
    if (!user) {
      return;
    }
    setPhotoMessage(null);
    const result = await pickProfilePhoto();
    if (result.kind === "denied") {
      setPhotoMessage("Profil fotoğrafı seçmek için galeri izni gerekli.");
      return;
    }
    if (result.kind === "error") {
      setPhotoMessage("Galeri açılamadı.");
      return;
    }
    if (result.kind !== "ok") {
      return;
    }
    setUploading(true);
    try {
      const media = await uploadProfileImage(user.userId, result.photo.uri);
      setProfile((prev) => (prev ? { ...prev, profileImage: media.filePath } : prev));
    } catch (caught) {
      setPhotoMessage(caught instanceof ApiError ? caught.message : "Fotoğraf yüklenemedi.");
    } finally {
      setUploading(false);
    }
  }, [user]);

  if (status !== "signedIn" || !user) {
    return (
      <AppScreen title="Profil">
        <EmptyState
          icon="person-circle-outline"
          title="Giriş yapmadın"
          text={SIGN_IN_REQUIRED}
          action={
            <View style={{ gap: space.sm }}>
              <PrimaryButton title="Giriş yap" onPress={() => router.push("/login")} />
              <PrimaryButton title="Kayıt ol" variant="secondary" onPress={() => router.push("/register")} />
            </View>
          }
        />
      </AppScreen>
    );
  }

  const activity: Activity[] = [
    ...observations.map((item) => ({
      key: `obs-${item.observationId}`,
      icon: "camera-outline" as IconName,
      title: "Kirlilik gözlemi",
      when: item.capturedAt,
      detail: OBSERVATION_STATUS_LABEL[item.analysisStatus] ?? item.analysisStatus,
      imageUrl: item.filePath ? observationImageUrl(item.filePath) : undefined,
    })),
    ...events.map((item) => ({
      key: `event-${item.eventId}`,
      icon: (item.createdBy === user.userId ? "flag-outline" : "people-outline") as IconName,
      title: item.title,
      when: item.eventDate,
      detail: item.isCompleted
        ? "Etkinlik tamamlandı"
        : item.createdBy === user.userId
          ? "Düzenlediğin etkinlik"
          : "Etkinliğe katılım",
      onPress: () => router.push(`/events/${item.eventId}`),
    })),
  ].sort((a, b) => new Date(b.when).getTime() - new Date(a.when).getTime());

  const initials = `${user.name.charAt(0)}${user.surname.charAt(0)}`.toUpperCase();
  const avatarUrl = profile?.profileImage ? observationImageUrl(profile.profileImage) : null;
  const level = getLevel(points);

  return (
    <AppScreen title="Profil" onRefresh={load}>
      <Card style={{ gap: space.md }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.lg }}>
          <Pressable
            onPress={changePhoto}
            disabled={uploading}
            accessibilityRole="button"
            accessibilityLabel="Profil fotoğrafını değiştir"
          >
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: radius.pill,
                backgroundColor: colors.greenTint,
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
              }}
            >
              {avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={{ width: 64, height: 64 }} />
              ) : (
                <Text style={{ fontSize: 22, fontWeight: "700", color: colors.green }}>{initials || "?"}</Text>
              )}
              {uploading ? (
                <View
                  style={{
                    position: "absolute",
                    inset: 0,
                    backgroundColor: "rgba(255,255,255,0.6)",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <ActivityIndicator color={colors.green} />
                </View>
              ) : null}
            </View>
            <View
              style={{
                position: "absolute",
                right: -2,
                bottom: -2,
                width: 24,
                height: 24,
                borderRadius: radius.pill,
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.line,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="camera-outline" size={14} color={colors.green} />
            </View>
          </Pressable>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={type.title} numberOfLines={1}>
              {user.name} {user.surname}
            </Text>
            <Text style={type.caption} numberOfLines={1}>
              {user.email}
            </Text>
            {profile?.city ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Icon name="location-outline" size={13} color={colors.muted} />
                <Text style={type.caption}>{profile.city}</Text>
              </View>
            ) : null}
          </View>
        </View>

        {profile?.bio ? <Text style={type.body}>{profile.bio}</Text> : null}

        <View style={{ gap: space.xs }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={[type.caption, { color: colors.green, fontWeight: "600" }]}>{level.current.name}</Text>
            <Text style={type.caption}>{points} puan</Text>
          </View>
          <View
            accessibilityRole="progressbar"
            accessibilityLabel="Bir sonraki seviyeye ilerleme"
            accessibilityValue={{ min: 0, max: 100, now: Math.round(level.ratio * 100) }}
            style={{ height: 8, borderRadius: radius.pill, backgroundColor: colors.surface, overflow: "hidden" }}
          >
            <View
              style={{
                width: `${level.ratio * 100}%`,
                height: "100%",
                borderRadius: radius.pill,
                backgroundColor: colors.green,
              }}
            />
          </View>
          <Text style={type.caption}>
            {level.next ? `${level.next.min - points} puan sonra ${level.next.name}` : "En yüksek seviyedesin."}
          </Text>
        </View>
      </Card>

      {photoMessage ? <Notice text={photoMessage} tone="error" /> : null}
      {error ? <Notice text={error} tone="error" /> : null}

      <View style={{ flexDirection: "row", gap: space.md }}>
        <StatTile label="Gözlem" value={loaded ? observations.length : null} icon="camera-outline" />
        <StatTile label="Etkinlik" value={loaded ? events.length : null} icon="people-outline" />
        <StatTile
          label="Tamamlanan"
          value={loaded ? events.filter((item) => item.isCompleted).length : null}
          icon="checkmark-done-outline"
        />
      </View>

      <SectionHeader title="Rozetler" />
      {badges.length > 0 ? (
        <Card style={{ gap: 0, paddingVertical: space.xs }}>
          {badges.map((badge, index) => (
            <View
              key={badge.badgeId}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: space.md,
                paddingVertical: space.md,
                borderTopWidth: index === 0 ? 0 : 1,
                borderTopColor: colors.line,
              }}
            >
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: radius.pill,
                  backgroundColor: colors.greenTint,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon name="ribbon-outline" size={18} color={colors.green} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[type.body, { fontWeight: "600" }]}>{badge.badgeName}</Text>
                {badge.badgeDescription ? <Text style={type.caption}>{badge.badgeDescription}</Text> : null}
              </View>
            </View>
          ))}
        </Card>
      ) : (
        <EmptyState
          icon="trophy-outline"
          title="Henüz rozet yok"
          text="Etkinliklere katılarak veya etkinlik düzenleyerek rozet kazanırsın."
        />
      )}

      <SectionHeader title="Aktivite geçmişi" />
      {loading && !loaded ? (
        <LoadingState />
      ) : activity.length > 0 ? (
        <Card style={{ gap: 0, paddingVertical: space.xs }}>
          {activity.map((item, index) => (
            <FadeInUp key={item.key} index={index}>
              <Pressable
                onPress={item.onPress}
                disabled={!item.onPress}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: space.md,
                  paddingVertical: space.md,
                  borderTopWidth: index === 0 ? 0 : 1,
                  borderTopColor: colors.line,
                }}
              >
                {item.imageUrl ? (
                  <Image
                    source={{ uri: item.imageUrl }}
                    style={{ width: 40, height: 40, borderRadius: radius.sm, backgroundColor: colors.surface }}
                  />
                ) : (
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: radius.sm,
                      backgroundColor: colors.greenTint,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon name={item.icon} size={20} color={colors.green} />
                  </View>
                )}
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[type.body, { fontWeight: "600" }]} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={type.caption}>
                    {item.detail} · {formatWhen(item.when)}
                  </Text>
                </View>
                {item.onPress ? <Icon name="chevron-forward" size={18} color={colors.subtle} /> : null}
              </Pressable>
            </FadeInUp>
          ))}
        </Card>
      ) : loaded ? (
        <EmptyState icon="time-outline" title="Henüz aktivite yok" text="Gözlem ve katıldığın etkinlikler burada listelenir." />
      ) : null}

      <PrimaryButton title="Çıkış yap" icon="log-out-outline" variant="secondary" onPress={() => logout()} />
    </AppScreen>
  );
}
