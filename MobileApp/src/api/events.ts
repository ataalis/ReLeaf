import { apiRequest } from "@/api/client";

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

export type EventPeriod = "upcoming" | "past";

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
  { after, take = EVENT_PAGE_SIZE }: { after?: EventSummary; take?: number } = {},
): Promise<EventPage> {
  const cursor = after ? `&afterDate=${encodeURIComponent(after.eventDate)}&afterId=${after.eventId}` : "";
  return apiRequest(`/api/events/page?period=${period}&take=${take}${cursor}`, { auth: false });
}

const ONGOING_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Gözlem eklenebilecek etkinlikler: yaklaşanlar ve son 24 saatte başlayıp tamamlanmamış olanlar. */
export async function getReportableEvents(): Promise<ReleafEvent[]> {
  const items = await getEvents();
  return items
    .filter((item) => !item.isCompleted && new Date(item.eventDate).getTime() > Date.now() - ONGOING_WINDOW_MS)
    .sort((a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime());
}

export async function getEvent(id: number): Promise<ReleafEvent> {
  return asEvent(await apiRequest<RawEvent>(`/api/events/${id}`, { auth: false }));
}

export async function getEventParticipants(id: number): Promise<Participant[]> {
  const users = await apiRequest<{ userId: number; name?: string; surname?: string }[]>(
    `/api/events/${id}/participants`,
    { auth: false },
  );
  return users.map((user) => ({
    userId: user.userId,
    name: user.name ?? "",
    surname: user.surname ?? "",
  }));
}

export function joinEvent(id: number): Promise<{ message: string }> {
  return apiRequest(`/api/events/${id}/join`, { method: "POST", auth: true });
}

export function leaveEvent(id: number): Promise<{ message: string }> {
  return apiRequest(`/api/events/${id}/leave`, { method: "POST", auth: true });
}

export async function getUserEvents(userId: number): Promise<ReleafEvent[]> {
  const items = await apiRequest<RawEvent[]>(`/api/events/users/${userId}/events`, { auth: true });
  return items.map(asEvent);
}
