const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const dateTime = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});
const isoDay = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "Asia/Kolkata",
});

export const formatPaise = (paise: number): string => rupees.format(paise / 100);
export const formatDateTime = (date: Date): string => dateTime.format(date);

/** Today in India as YYYY-MM-DD, whatever time zone the server runs in. */
export const todayInIndia = (now = new Date()): string => isoDay.format(now);

/** Shows a YYYY-MM-DD date as DD/MM/YYYY without any time zone conversion. */
export const formatDay = (day: string): string => day.split("-").reverse().join("/");

/** Turns "199" or "199.50" into paise without floating-point maths. Null if invalid. */
export function parseRupees(text: string): number | null {
  const match = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

export const isUuid = (value: string): boolean =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
