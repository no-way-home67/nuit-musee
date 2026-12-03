const API_URL = process.env.NEXT_PUBLIC_API_URL;

export type Room = {
  id: number;
  slug: string;
  name: string;
  description: string;
  color: string;
  order: number;
  activityUrl: string | null;
  activityLabel: string | null;
};

export type Exhibit = {
  id: number;
  slug: string;
  title: string;
  year: number;
  summary: string;
  story: string;
  inventor: string;
  imageUrl: string | null;
  imageAlt: string | null;
  roomId: number;
  room?: Room;
};

export type RoomWithExhibits = Room & { exhibits: Exhibit[] };

export type TourStep = {
  id: number;
  order: number;
  guideText: string;
  exhibit: Exhibit;
};

export type Tour = {
  id: number;
  slug: string;
  title: string;
  intro: string;
};

export type TourWithSteps = Tour & { steps: TourStep[] };

async function get<T>(path: string): Promise<T | null> {
  const res = await fetch(`${API_URL}${path}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API error ${res.status} on ${path}`);
  return res.json() as Promise<T>;
}

export async function getRooms() {
  return (await get<Room[]>('/rooms')) ?? [];
}

export function getRoom(slug: string) {
  return get<RoomWithExhibits>(`/rooms/${encodeURIComponent(slug)}`);
}

export async function getExhibits() {
  return (await get<Exhibit[]>('/exhibits')) ?? [];
}

export function getExhibit(slug: string) {
  return get<Exhibit>(`/exhibits/${encodeURIComponent(slug)}`);
}

export async function getTours() {
  return (await get<Tour[]>('/tours')) ?? [];
}

export function getTour(slug: string) {
  return get<TourWithSteps>(`/tours/${encodeURIComponent(slug)}`);
}
