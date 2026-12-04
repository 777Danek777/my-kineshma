export const cityTimeZone = "Europe/Moscow";
export const dayPeriods = ["morning", "day", "evening", "night"] as const;
export type DayPeriod = (typeof dayPeriods)[number];
export const periodDetails: Record<DayPeriod, { label: string; caption: string; hours: string }> = {
  morning: { label: "Утро", caption: "Кинешма просыпается", hours: "05:00–10:00" },
  day: { label: "День", caption: "День в Кинешме", hours: "10:00–17:00" },
  evening: { label: "Вечер", caption: "Вечер на Волге", hours: "17:00–22:00" },
  night: { label: "Ночь", caption: "Огни ночной Кинешмы", hours: "22:00–05:00" },
};
const hourFormatter = new Intl.DateTimeFormat("en-GB", { timeZone: cityTimeZone, hour: "2-digit", hourCycle: "h23" });
/** Fixed editorial time windows, independent of the visitor/server time zone. */
export function cityPeriod(at: number | Date): DayPeriod {
  const hour = Number(hourFormatter.format(at));
  if (hour >= 5 && hour < 10) return "morning";
  if (hour >= 10 && hour < 17) return "day";
  if (hour >= 17 && hour < 22) return "evening";
  return "night";
}
