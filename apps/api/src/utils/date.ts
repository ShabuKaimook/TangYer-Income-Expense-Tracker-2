import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";

dayjs.extend(utc);

/** `2026-12-29` */
export const DAY = "YYYY-MM-DD";
/** `2026-12` */
export const MONTH = "YYYY-MM";

/** Hours ahead of UTC. Thailand has no daylight saving time, so this never changes. */
const BANGKOK_OFFSET = 7;

/**
 * The clock in Bangkok, for `format` and for counting days. Do not turn it back into a `Date`.
 * It is a UTC time moved 7 hours, because `utcOffset()` is an hour wrong on devices with daylight saving time.
 */
export const inBangkok = (date: Date) => dayjs.utc(date).add(BANGKOK_OFFSET, "hour");

/** A day or month without a time, to count from: `calendar("2026-12").add(1, "month").format(MONTH)`. */
export const calendar = (dayOrMonth: string) => dayjs.utc(dayOrMonth);

/** Midnight in Bangkok, at the start of a day or a month. */
export const startInBangkok = (dayOrMonth: string) => calendar(dayOrMonth).subtract(BANGKOK_OFFSET, "hour").toDate();

/** First days of the weeks of a month: 1, 8, 15, 22, and 29 when the month is longer. */
export const weekStarts = (month: string) => {
  const first = calendar(month);
  return [0, 7, 14, 21, 28]
    .filter((days) => days < first.daysInMonth())
    .map((days) => first.add(days, "day").format(DAY));
};
