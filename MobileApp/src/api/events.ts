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

export async function getCompletedEvents(): Promise<ReleafEvent[]> {
  const items = await apiRequest<RawEvent[]>("/api/events/completed", { auth: false });
  return items.map(asEvent);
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
