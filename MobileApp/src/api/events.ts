import { File } from "expo-file-system";
import { apiFormRequest, apiRequest } from "@/api/client";
import { EventFilters, EventPeriod, filterQuery, NO_FILTERS } from "@/api/eventFilters";

export type ReleafEvent = {
  eventId: number;
  eventDate: string;
  location: string;
  latitude: number;
  longitude: number;
  title: string;
  description: string;
  isCompleted: boolean;
  createdBy: number;
  participants?: { userId: number }[];
};

export type Participant = {
  userId: number;
  name: string;
  surname: string;
  /** Profil fotoğrafının yolu */
  profileImage: string | null;
};

type RawEvent = ReleafEvent & {
  participants?: { userId?: number }[];
};

function asEvent(raw: RawEvent): ReleafEvent {
  return {
    eventId: raw.eventId,
    eventDate: raw.eventDate,
    location: raw.location,
    latitude: raw.latitude,
    longitude: raw.longitude,
    title: raw.title,
    description: raw.description,
    isCompleted: raw.isCompleted,
    createdBy: raw.createdBy,
    participants: (raw.participants ?? [])
      .filter((item) => typeof item.userId === "number")
      .map((item) => ({ userId: item.userId as number })),
  };
}

export async function getEvents(): Promise<ReleafEvent[]> {
  const items = await apiRequest<RawEvent[]>("/api/events", { auth: false });
  return items.map(asEvent);
}

export async function getUpcomingEvents(): Promise<ReleafEvent[]> {
  const items = await apiRequest<RawEvent[]>("/api/events/upcoming", { auth: false });
  return items.map(asEvent);
}

/** Başlama saati geçmemiş ve tamamlanmamış etkinlik: yalnızca bunlara katılınabilir. */
export function isUpcoming(event: Pick<ReleafEvent, "isCompleted" | "eventDate">): boolean {
  return !event.isCompleted && new Date(event.eventDate).getTime() > Date.now();
}

/** Liste kartının gösterdiği alanlar; etkinliğin tamamı detay sayfasında alınır. */
export type EventSummary = {
  eventId: number;
  eventDate: string;
  title: string;
  location: string;
  eventType: string;
  isCompleted: boolean;
  participantCount: number;
  coverPath: string | null;
};

export type EventPage = { items: EventSummary[]; hasMore: boolean };

export const EVENT_PAGE_SIZE = 20;
/** Sunucunun tek istekte verdiği en fazla etkinlik (EventsController, MaxPageSize). */
export const MAX_EVENT_PAGE_SIZE = 100;

/** Yaklaşanlar en yakından, geçmiştekiler en yeniden başlar. after: önceki sayfanın son etkinliği. */
export function getEventPage(
  period: EventPeriod,
  {
    after,
    take = EVENT_PAGE_SIZE,
    filters = NO_FILTERS,
  }: { after?: EventSummary; take?: number; filters?: EventFilters } = {},
): Promise<EventPage> {
  const cursor = after ? `&afterDate=${encodeURIComponent(after.eventDate)}&afterId=${after.eventId}` : "";
  return apiRequest(`/api/events/page?period=${period}&take=${take}${cursor}${filterQuery(period, filters)}`, { auth: false });
}

export async function getEventCount(period: EventPeriod, filters: EventFilters): Promise<number> {
  const { count } = await apiRequest<{ count: number }>(
    `/api/events/count?period=${period}${filterQuery(period, filters)}`,
    { auth: false },
  );
  return count;
}

const ONGOING_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Gözlem eklenebilecek etkinlikler: yaklaşanlar ve son 24 saatte başlayıp tamamlanmamış olanlar. */
export async function getReportableEvents(): Promise<ReleafEvent[]> {
  const items = await getEvents();
  return items
    .filter((item) => !item.isCompleted && new Date(item.eventDate).getTime() > Date.now() - ONGOING_WINDOW_MS)
    .sort((a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime());
}

/** Etkinlik fotoğrafının türü (sunucudaki mediaType) */
export type PhotoPhase = "before" | "after" | "general";

export type EventPhoto = { mediaId: number; filePath: string; phase: PhotoPhase };

export type EventDetail = ReleafEvent & {
  eventType: string;
  creatorName: string;
  /** Kuruluş adına açıldıysa kuruluşun adı */
  organizationName: string | null;
  /** Yüklenme sırasıyla */
  photos: EventPhoto[];
  /** Karşılaştırmada gösterilecek çift; ikisi de yoksa null */
  comparison: { before: EventPhoto; after: EventPhoto } | null;
};

type RawEventDetail = RawEvent & {
  eventType?: string;
  creator?: { name?: string; surname?: string } | null;
  organization?: { name?: string } | null;
  mediaList?: { mediaId: number; filePath?: string; mediaType?: string | null }[];
  showcaseBeforeMediaId?: number | null;
  showcaseAfterMediaId?: number | null;
};

// Web ile aynı kural (beforeAfter.js): organizatörün seçtiği çift, yoksa ilk "önce" ve son "sonra"
function getComparison(raw: RawEventDetail, photos: EventPhoto[]): EventDetail["comparison"] {
  const befores = photos.filter((photo) => photo.phase === "before");
  const afters = photos.filter((photo) => photo.phase === "after");
  const before = befores.find((photo) => photo.mediaId === raw.showcaseBeforeMediaId) ?? befores[0];
  const after = afters.find((photo) => photo.mediaId === raw.showcaseAfterMediaId) ?? afters.at(-1);
  return before && after ? { before, after } : null;
}

export async function getEvent(id: number): Promise<EventDetail> {
  const raw = await apiRequest<RawEventDetail>(`/api/events/${id}`, { auth: false });
  const photos = (raw.mediaList ?? [])
    .flatMap(({ mediaId, filePath, mediaType }): EventPhoto[] =>
      filePath
        ? [{ mediaId, filePath, phase: mediaType === "before" || mediaType === "after" ? mediaType : "general" }]
        : [],
    )
    .sort((a, b) => a.mediaId - b.mediaId);
  return {
    ...asEvent(raw),
    eventType: raw.eventType ?? "diger",
    creatorName: [raw.creator?.name, raw.creator?.surname].filter(Boolean).join(" "),
    organizationName: raw.organization?.name ?? null,
    photos,
    comparison: getComparison(raw, photos),
  };
}

/** Yalnızca düzenleyen ve katılımcılar ekleyebilir; "after" etkinlik başlamadan kabul edilmez. */
export function addEventPhoto(eventId: number, uri: string, phase: PhotoPhase): Promise<unknown> {
  const form = new FormData();
  form.append("file", new File(uri));
  form.append("phase", phase);
  return apiFormRequest(`/api/events/${eventId}/media`, form);
}

export async function getEventParticipants(id: number): Promise<Participant[]> {
  const users = await apiRequest<{ userId: number; name?: string; surname?: string; profileImage?: string | null }[]>(
    `/api/events/${id}/participants`,
    { auth: false },
  );
  return users.map((user) => ({
    userId: user.userId,
    name: user.name ?? "",
    surname: user.surname ?? "",
    profileImage: user.profileImage ?? null,
  }));
}

export function joinEvent(id: number): Promise<{ message: string }> {
  return apiRequest(`/api/events/${id}/join`, { method: "POST", auth: true });
}

export function leaveEvent(id: number): Promise<{ message: string }> {
  return apiRequest(`/api/events/${id}/leave`, { method: "POST", auth: true });
}

/** Kullanıcının katıldığı etkinlikler */
export async function getUserEvents(userId: number): Promise<(ReleafEvent & EventSummary)[]> {
  const items = await apiRequest<RawEventDetail[]>(`/api/events/users/${userId}/events`, { auth: true });
  return items.map((raw) => {
    const media = [...(raw.mediaList ?? [])].sort((a, b) => a.mediaId - b.mediaId);
    const cover = media.find((item) => item.mediaId === raw.showcaseAfterMediaId) ?? media[0];
    return {
      ...asEvent(raw),
      eventType: raw.eventType ?? "diger",
      participantCount: raw.participants?.length ?? 0,
      coverPath: cover?.filePath ?? null,
    };
  });
}

export type EventComparison = {
  eventId: number;
  title: string;
  participantCount: number;
  beforePath: string;
  afterPath: string;
};

/** Önce ve sonra fotoğrafı olan en yeni etkinlik; yoksa null */
export async function getLatestComparison(): Promise<EventComparison | null> {
  return (await apiRequest<EventComparison | undefined>("/api/events/latest-comparison", { auth: false })) ?? null;
}
