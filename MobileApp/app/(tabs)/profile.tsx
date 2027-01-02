import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Alert, Pressable, Text, View } from "react-native";
import { resendVerification } from "@/api/auth";
import { ApiError } from "@/api/client";
import { EventSummary, getUserEvents, ReleafEvent } from "@/api/events";
import { getMyObservations, Observation, observationStatusLabel, observationImageUrl } from "@/api/observations";
import { deleteAccount, getUserBadges, getUserPoints, getUserProfile, uploadProfileImage, UserBadge, UserProfile } from "@/api/users";
import { useAuth } from "@/auth/AuthContext";
import { pickProfilePhoto } from "@/capture/camera";
import { FadeImage } from "@/components/FadeImage";
import { FadeInUp, Windmill } from "@/components/motion";
import { Bone, RowBones, SkeletonGroup } from "@/components/Skeleton";
import {
  AppScreen,
  Card,
  EmptyState,
  Icon,
  IconName,
  Notice,
  PrimaryButton,
  SectionHeader,
  StatTile,
  formatWhen,
} from "@/components/ui";
import { keepEventPreview } from "@/eventPreview";
import { getLevel } from "@/levels";
import { colors, font, radius, space, type } from "@/theme";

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
  const [events, setEvents] = useState<(ReleafEvent & EventSummary)[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [badges, setBadges] = useState<UserBadge[]>([]);
  const [points, setPoints] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [photoMessage, setPhotoMessage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [detailsLoaded, setDetailsLoaded] = useState(false);
  const [verification, setVerification] = useState<{ tone: "info" | "success" | "error"; text: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) {
      setObservations([]);
      setEvents([]);
      setProfile(null);
      setBadges([]);
      setPoints(0);
      setLoaded(false);
      setDetailsLoaded(false);
      return;
    }
    setError(null);
    try {
      const [mine, joined] = await Promise.all([getMyObservations(), getUserEvents(user.userId)]);
      setObservations(mine);
      setEvents(joined);
      setLoaded(true);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Geçmiş alınamadı.");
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
    setDetailsLoaded(true);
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

  async function sendVerification() {
    setVerification({ tone: "info", text: "Gönderiliyor" });
    try {
      await resendVerification();
      setVerification({ tone: "success", text: "Bağlantıyı gönderdik. Gelmezse spam klasörüne de bak." });
    } catch (caught) {
      setVerification({ tone: "error", text: caught instanceof ApiError ? caught.message : "Bağlantı gönderilemedi." });
    }
  }

  function confirmDelete(userId: number) {
    Alert.alert(
      "Hesabın silinsin mi?",
      "Profilin, bildirimlerin, fotoğrafların, yorumların, puanların ve rozetlerin kalıcı olarak silinir. Düzenlediğin, henüz tamamlanmamış etkinlikler iptal olur. Bu işlem geri alınamaz.",
      [
        { text: "Vazgeç", style: "cancel" },
        {
          text: "Hesabımı sil",
          style: "destructive",
          onPress: async () => {
            setDeleting(true);
            setDeleteError(null);
            try {
              await deleteAccount(userId);
              await logout();
            } catch (caught) {
              setDeleteError(caught instanceof ApiError ? caught.message : "Hesap silinemedi.");
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );
  }

  if (status !== "signedIn" || !user) {
    return (
      <AppScreen title="Profil">
        <EmptyState
          icon="user"
          title="Giriş yapmadın"
          text="Etkinliklere katılmak, kirlilik bildirmek ve kendi ormanını büyütmek için giriş yap."
          action={
            <View style={{ gap: space.sm }}>
              <PrimaryButton title="Giriş yap" onPress={() => router.push({ pathname: "/login", params: { back: "1" } })} />
              <PrimaryButton title="Kayıt ol" variant="secondary" onPress={() => router.push({ pathname: "/register", params: { back: "1" } })} />
            </View>
          }
        />
      </AppScreen>
    );
  }

  const activity: Activity[] = [
    ...observations.map((item) => ({
      key: `obs-${item.observationId}`,
      icon: "camera" as IconName,
      title: "Kirlilik gözlemi",
      when: item.capturedAt,
      detail: observationStatusLabel(item.analysisStatus),
      imageUrl: item.filePath ? observationImageUrl(item.filePath) : undefined,
    })),
    ...events.map((item) => ({
      key: `event-${item.eventId}`,
      icon: (item.createdBy === user.userId ? "flag" : "users") as IconName,
      title: item.title,
      when: item.eventDate,
      detail: item.isCompleted
        ? "Etkinlik tamamlandı"
        : item.createdBy === user.userId
          ? "Düzenlediğin etkinlik"
          : "Etkinliğe katılım",
      onPress: () => {
        keepEventPreview(item);
        router.push(`/events/${item.eventId}`);
      },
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
                <FadeImage source={{ uri: avatarUrl }} style={{ width: 64, height: 64 }} />
              ) : (
                <Text style={{ fontSize: 22, fontFamily: font.bold, color: colors.green }}>{initials || "?"}</Text>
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
                  <Windmill size={26} />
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
              <Icon name="camera" size={14} color={colors.green} />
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
                <Icon name="map-pin" size={13} color={colors.muted} />
                <Text style={type.caption}>{profile.city}</Text>
              </View>
            ) : null}
          </View>
        </View>

        {profile?.bio ? <Text style={type.body}>{profile.bio}</Text> : null}

        {detailsLoaded ? (
          <View style={{ gap: space.xs }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={[type.caption, { color: colors.green, fontFamily: font.semibold }]}>{level.current.name}</Text>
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
        ) : (
          <SkeletonGroup label="Puanın yükleniyor" style={{ gap: space.sm }}>
            <Bone width="40%" height={14} />
            <Bone height={8} round={radius.pill} />
            <Bone width="55%" height={12} />
          </SkeletonGroup>
        )}
      </Card>

      {profile?.emailVerified === false ? (
        <Card style={{ gap: space.md }}>
          <View style={{ gap: 2 }}>
            <Text style={type.heading}>E-postanı doğrula</Text>
            <Text style={type.caption}>{user.email} adresine gönderdiğimiz bağlantıyı aç.</Text>
          </View>
          {verification ? <Notice text={verification.text} tone={verification.tone} /> : null}
          {verification?.tone === "success" ? null : (
            <PrimaryButton
              title="Bağlantıyı tekrar gönder"
              icon="mail"
              variant="secondary"
              disabled={verification?.tone === "info"}
              onPress={sendVerification}
            />
          )}
        </Card>
      ) : null}
      {photoMessage ? <Notice text={photoMessage} tone="error" /> : null}
      {error ? <Notice text={error} tone="error" /> : null}

      <View style={{ flexDirection: "row", gap: space.md }}>
        <StatTile label="Gözlem" value={loaded ? observations.length : null} icon="camera" />
        <StatTile label="Etkinlik" value={loaded ? events.length : null} icon="users" />
        <StatTile
          label="Tamamlanan"
          value={loaded ? events.filter((item) => item.isCompleted).length : null}
          icon="check-circle"
        />
      </View>

      <SectionHeader title="Rozetler" />
      {!detailsLoaded ? (
        <SkeletonGroup label="Rozetler yükleniyor">
          <Card style={{ paddingVertical: space.xs }}>
            <RowBones count={2} size={36} />
          </Card>
        </SkeletonGroup>
      ) : badges.length > 0 ? (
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
                <Icon name="award" size={18} color={colors.green} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[type.body, { fontFamily: font.semibold }]}>{badge.badgeName}</Text>
                {badge.badgeDescription ? <Text style={type.caption}>{badge.badgeDescription}</Text> : null}
              </View>
            </View>
          ))}
        </Card>
      ) : (
        <EmptyState
          icon="award"
          title="Henüz rozet yok"
          text="Etkinliklere katılarak veya etkinlik düzenleyerek rozet kazanırsın."
        />
      )}

      <SectionHeader title="Aktivite geçmişi" />
      {!loaded && !error ? (
        <SkeletonGroup label="Geçmiş yükleniyor">
          <Card style={{ paddingVertical: space.xs }}>
            <RowBones count={4} size={40} round={radius.sm} />
          </Card>
        </SkeletonGroup>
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
                  <FadeImage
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
                  <Text style={[type.body, { fontFamily: font.semibold }]} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={type.caption}>
                    {item.detail} · {formatWhen(item.when)}
                  </Text>
                </View>
                {item.onPress ? <Icon name="chevron-right" size={18} color={colors.subtle} /> : null}
              </Pressable>
            </FadeInUp>
          ))}
        </Card>
      ) : loaded ? (
        <EmptyState icon="clock" title="Henüz aktivite yok" text="Gözlem ve katıldığın etkinlikler burada listelenir." />
      ) : null}

      <PrimaryButton title="Çıkış yap" icon="log-out" variant="secondary" disabled={deleting} onPress={() => logout()} />
      {deleteError ? <Notice text={deleteError} tone="error" /> : null}
      <Pressable
        onPress={() => confirmDelete(user.userId)}
        disabled={deleting}
        accessibilityRole="button"
        style={({ pressed }) => ({ minHeight: 44, alignItems: "center", justifyContent: "center", opacity: pressed || deleting ? 0.6 : 1 })}
      >
        <Text style={{ fontFamily: font.semibold, fontSize: 14, color: colors.danger }}>
          {deleting ? "Hesabın siliniyor" : "Hesabımı sil"}
        </Text>
      </Pressable>
    </AppScreen>
  );
}
