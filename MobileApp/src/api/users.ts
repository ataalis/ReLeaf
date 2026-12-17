import { apiFormRequest, apiRequest } from "@/api/client";

export type UserProfile = {
  userId: number;
  name: string;
  surname: string;
  email?: string;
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

export function getUserBadges(userId: number): Promise<UserBadge[]> {
  return apiRequest<UserBadge[]>(`/api/Badge/user/${userId}`, { auth: true });
}

export async function getUserPoints(userId: number): Promise<number> {
  const data = await apiRequest<{ totalPoints?: number }>(`/api/events/users/${userId}/points`, { auth: true });
  return data.totalPoints ?? 0;
}

// Fotoğrafı yükleyip doğrudan profil fotoğrafı yapar; dönen filePath yeni fotoğrafın yoludur.
export function uploadProfileImage(userId: number, uri: string): Promise<{ mediaId: number; filePath: string }> {
  const form = new FormData();
  form.append("file", {
    uri,
    name: "profile.jpg",
    type: "image/jpeg",
  } as unknown as Blob);
  return apiFormRequest<{ mediaId: number; filePath: string }>(
    `/api/User/${userId}/upload?setAsProfileImage=true`,
    form,
    true,
  );
}
