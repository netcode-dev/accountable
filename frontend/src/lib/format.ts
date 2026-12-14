const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export const money = (cents: number) => dollars.format(cents / 100);

export function shortMoney(cents: number): string {
  const value = cents / 100;
  const trim = (n: number) => String(Math.round(n * 10) / 10);
  if (value < 1000) return `$${Math.round(value)}`;
  if (value < 10_000) return `$${trim(value / 1000)}k`;
  if (value < 999_500) return `$${Math.round(value / 1000)}k`;
  return `$${trim(value / 1_000_000)}m`;
}

// Read the date parts as local time, so the day never shifts
export function parseDate(iso: string): Date {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function shortDate(iso: string): string {
  const date = parseDate(iso);
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

export const formatDate = (iso: string) => `${shortDate(iso)} ${parseDate(iso).getFullYear()}`;

export const monthLabel = (month: string) => MONTHS[Number(month.slice(5, 7)) - 1];

// Set once signed in. Until then, the viewer's own
let teamTimeZone: string | undefined;

export function setTeamTimeZone(timeZone: string | undefined) {
  teamTimeZone = timeZone;
}

// The date and time on the team's clocks
function teamTime(now: Date) {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone: teamTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  return Object.fromEntries(format.formatToParts(now).map((part) => [part.type, part.value]));
}

export function todayISO(now = new Date()) {
  const { year, month, day } = teamTime(now);
  return `${year}-${month}-${day}`;
}

export function nowLocal(now = new Date()) {
  const { hour, minute } = teamTime(now);
  return `${todayISO(now)}T${hour}:${minute}`;
}

export function longDay(now = new Date()): string {
  const date = parseDate(todayISO(now));
  const weekday = date.toLocaleDateString("en-GB", { weekday: "long" });
  const month = date.toLocaleDateString("en-GB", { month: "long" });
  return `${weekday}, ${date.getDate()} ${month}`;
}
