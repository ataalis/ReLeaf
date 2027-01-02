import { apiRequest, apiUpload } from "@/api/client";

export type UserProfile = {
  userId: number;
  name: string;
  surname: string;
  /** E-posta ve doğrulama bilgisi yalnızca kişinin kendi profilinde gelir */
  email?: string;
  emailVerified?: boolean;
  bio?: string | null;
  city?: string | null;
  profileImage?: string | null;
};

export type UserBadge = {
  badgeId: number;
  badgeName: string;
  badgeDescription: string;
};

export function getUserProfile(userId: number): Promise<UserProfile> {
  return apiRequest<UserProfile>(`/api/User/${userId}`, { auth: true });
}

/** Gönderilmeyen alanlar sunucuda silinir, o yüzden hepsi birlikte gönderilir. */
export function updateProfile(userId: number, profile: Pick<UserProfile, "name" | "surname" | "email" | "bio" | "city">): Promise<void> {
  return apiRequest<void>(`/api/User/${userId}`, { method: "PUT", body: profile });
}

export function deleteAccount(userId: number): Promise<void> {
  return apiRequest<void>(`/api/User/${userId}`, { method: "DELETE" });
}

export function getUserBadges(userId: number): Promise<UserBadge[]> {
  return apiRequest<UserBadge[]>(`/api/Badge/user/${userId}`, { auth: true });
}

export async function getUserPoints(userId: number): Promise<number> {
  const data = await apiRequest<{ totalPoints?: number }>(`/api/events/users/${userId}/points`, { auth: true });
  return data.totalPoints ?? 0;
}

// Fotoğrafı yükleyip doğrudan profil fotoğrafı yapar; dönen filePath yeni fotoğrafın yoludur.
export function uploadProfileImage(userId: number, uri: string): Promise<{ mediaId: number; filePath: string }> {
  return apiUpload(`/api/User/${userId}/upload?setAsProfileImage=true`, uri);
}
