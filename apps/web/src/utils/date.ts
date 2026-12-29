import dayjs from "dayjs";
import "dayjs/locale/th";
import buddhistEra from "dayjs/plugin/buddhistEra";
import utc from "dayjs/plugin/utc";
import { text } from "@/utils/text";

dayjs.extend(utc);
dayjs.extend(buddhistEra);

/** `2026-12-29` */
const DAY = "YYYY-MM-DD";
/** `2026-12` */
const MONTH = "YYYY-MM";

/** Hours ahead of UTC. Thailand has no daylight saving time, so this never changes. */
const BANGKOK_OFFSET = 7;

/**
 * The clock in Bangkok, for `format` and for counting days. Do not turn it back into a `Date`.
 * It is a UTC time moved 7 hours, because `utcOffset()` is an hour wrong on devices with daylight saving time.
 * `BBBB` shows the Buddhist year. Stored dates stay Gregorian.
 */
const inBangkok = (date: Date | string) => dayjs.utc(date).add(BANGKOK_OFFSET, "hour").locale("th");

/** A day or month without a time. */
const calendar = (dayOrMonth: string) => dayjs.utc(dayOrMonth).locale("th");

/** `2026-12-29`, for the day in Bangkok. */
export const dayKey = (date: Date | string) => inBangkok(date).format(DAY);
/** `2026-12`, for the month in Bangkok. */
export const monthKey = (date: Date | string) => inBangkok(date).format(MONTH);

/** `2026-12-28` for one day before the 29th. */
export const daysBefore = (now: Date, days: number) => inBangkok(now).subtract(days, "day").format(DAY);

export const shiftMonth = (month: string, by: number) => calendar(month).add(by, "month").format(MONTH);

/** Newest first, starting with the current month. */
export const recentMonths = (now: Date, count: number) =>
  Array.from({ length: count }, (_, index) => shiftMonth(monthKey(now), -index));

/** `29 ธ.ค. 2569` */
export const formatDate = (iso: string) => inBangkok(iso).format("D MMM BBBB");
/** `29 ธ.ค. 2569 08:12` */
export const formatDateTime = (iso: string) => inBangkok(iso).format("D MMM BBBB HH:mm");

/** `วันนี้ 29 ธ.ค.`, `เมื่อวาน 28 ธ.ค.` or `อา. 27 ธ.ค.` */
export const formatDayLabel = (iso: string, now: Date) => {
  const date = inBangkok(iso);
  if (dayKey(iso) === dayKey(now)) return `${text.today} ${date.format("D MMM")}`;
  if (dayKey(iso) === daysBefore(now, 1)) return `${text.yesterday} ${date.format("D MMM")}`;
  return date.format("dd D MMM");
};

/** `ธ.ค. 2569` */
export const formatMonth = (month: string) => calendar(month).format("MMM BBBB");
/** `ธ.ค.` */
export const formatMonthName = (month: string) => calendar(month).format("MMM");
/** `อ.` */
export const formatWeekday = (day: string) => calendar(day).format("dd");
/** `2569` for 2026. */
export const toBuddhistYear = (year: number) => calendar(`${year}-01`).format("BBBB");

/** Values for date and time inputs, in Bangkok time. */
export const toDateInput = dayKey;
export const toTimeInput = (iso: string) => inBangkok(iso).format("HH:mm");
export const fromDateInputs = (date: string, time: string) => `${date}T${time}:00+07:00`;

/** Days 1-7, 8-14, 15-21, 22-28, and 29 to the end when the month is longer. */
export const weeksOfMonth = (month: string) => {
  const last = calendar(month).daysInMonth();
  return [1, 8, 15, 22, 29]
    .filter((from) => from <= last)
    .map((from) => ({ from, to: Math.min(from + 6, last), key: calendar(month).date(from).format(DAY) }));
};
