/** Killzones in New York time, so US daylight saving is handled by the tz database. */
export const ZONES = [
  { id: "Asia", from: 20 * 60, to: 24 * 60 },
  { id: "London", from: 2 * 60, to: 5 * 60 },
  { id: "New York", from: 7 * 60, to: 10 * 60 },
] as const;

const fmt = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function nyClock(d: Date) {
  const p = Object.fromEntries(fmt.formatToParts(d).map((x) => [x.type, x.value]));
  return { day: DAYS.indexOf(p.weekday), min: Number(p.hour) * 60 + Number(p.minute) };
}

export const marketOpen = (d: Date) => {
  const { day, min } = nyClock(d);
  return !(day === 6 || (day === 5 && min >= 1020) || (day === 0 && min < 1020));
};

export function zoneAt(d: Date) {
  const { min } = nyClock(d);
  return (marketOpen(d) && ZONES.find((z) => min >= z.from && min < z.to)?.id) || null;
}

/** minutes = time left when active, otherwise time until the next open session. */
export function zoneStatus(now: Date) {
  const { min } = nyClock(now);
  return ZONES.map((z) => {
    if (zoneAt(now) === z.id) return { ...z, active: true, minutes: z.to - min };
    let wait = (z.from - min + 1440) % 1440;
    for (let i = 0; i < 4 && !marketOpen(new Date(now.getTime() + wait * 60_000)); i++) wait += 1440;
    return { ...z, active: false, minutes: wait };
  });
}
