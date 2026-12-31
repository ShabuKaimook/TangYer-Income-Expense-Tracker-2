import { expect, test } from "bun:test";
import { DAY, inBangkok, MONTH, startInBangkok, weekStarts } from "@/utils/date";

test("days and months follow the clock in Bangkok", () => {
  expect(inBangkok(new Date("2026-12-31T17:30:00Z")).format(MONTH)).toBe("2027-01");
  expect(inBangkok(new Date("2026-12-31T16:59:59Z")).format(DAY)).toBe("2026-12-31");
  expect(startInBangkok("2026-12-29").toISOString()).toBe("2026-12-28T17:00:00.000Z");
  expect(startInBangkok("2026-12").toISOString()).toBe("2026-11-30T17:00:00.000Z");
});

test("the server's own daylight saving time changes nothing", () => {
  // The tests run in New York time, where clocks jump on 10 March 2024.
  expect(inBangkok(new Date("2024-03-09T20:25:00Z")).format("HH:mm")).toBe("03:25");
});

test("a month has 4 or 5 weeks", () => {
  expect(weekStarts("2027-02")).toEqual(["2027-02-01", "2027-02-08", "2027-02-15", "2027-02-22"]);
  expect(weekStarts("2028-02").at(-1)).toBe("2028-02-29");
});
