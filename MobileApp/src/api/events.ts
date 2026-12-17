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
export function isUpcoming(event: ReleafEvent): boolean {
  return !event.isCompleted && new Date(event.eventDate).getTime() > Date.now();
}

/** Tamamlanmış ya da saati geçmiş etkinlikler, en yeniden eskiye. */
export async function getPastEvents(): Promise<ReleafEvent[]> {
  const items = await getEvents();
  return items
    .filter((item) => !isUpcoming(item))
    .sort((a, b) => new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime());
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
  const items = await apiRequest<RawEvent[]>(`/api/events/users/${userId}/events`, { auth: false });
  return items.map(asEvent);
}
