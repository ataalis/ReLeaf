export type EventPeriod = "upcoming" | "past";

export type DateFilter = "all" | "weekend" | "week" | "month";

export type EventFilters = {
  /** Boşsa bütün türler */
  types: string[];
  date: DateFilter;
  near: { latitude: number; longitude: number; km: number } | null;
};

export const NO_FILTERS: EventFilters = { types: [], date: "all", near: null };

const DAY_MS = 24 * 60 * 60 * 1000;

/** Sınırlar telefonun saat dilimine göredir; to dahil değildir. */
function dateRange(period: EventPeriod, date: DateFilter): { from?: Date; to?: Date } {
  if (date === "all") return {};
  const now = new Date();
  if (date === "weekend") {
    // Cumartesi 00:00 - pazartesi 00:00; pazar günündeysek dün başlayan hafta sonu
    const toSaturday = now.getDay() === 0 ? -1 : 6 - now.getDay();
    const day = (offset: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + toSaturday + offset);
    return { from: day(0), to: day(2) };
  }
  const span = (date === "week" ? 7 : 30) * DAY_MS;
  return period === "upcoming" ? { to: new Date(now.getTime() + span) } : { from: new Date(now.getTime() - span) };
}

/** Sunucudaki EventFilterQuery alanları; "&" ile başlar ya da boştur. */
export function filterQuery(period: EventPeriod, { types, date, near }: EventFilters): string {
  const { from, to } = dateRange(period, date);
  return [
    ...types.map((type) => `&types=${type}`),
    from ? `&from=${from.toISOString()}` : "",
    to ? `&to=${to.toISOString()}` : "",
    // Yaklaşık 1 km'ye yuvarlanır: filtre için yeterli, tam konum sunucuya gitmez
    near ? `&latitude=${near.latitude.toFixed(2)}&longitude=${near.longitude.toFixed(2)}&radiusKm=${near.km}` : "",
  ].join("");
}
