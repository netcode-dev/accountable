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

const two = (n: number) => String(n).padStart(2, "0");

export const todayISO = (now = new Date()) =>
  `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;

export const nowLocal = (now = new Date()) =>
  `${todayISO(now)}T${two(now.getHours())}:${two(now.getMinutes())}`;

export function longDay(now = new Date()): string {
  const weekday = now.toLocaleDateString("en-GB", { weekday: "long" });
  const month = now.toLocaleDateString("en-GB", { month: "long" });
  return `${weekday}, ${now.getDate()} ${month}`;
}
