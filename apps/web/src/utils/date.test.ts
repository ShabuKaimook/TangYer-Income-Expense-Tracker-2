import { expect, test } from "bun:test";
import { formatDateTime, formatDayLabel, toTimeInput } from "@/utils/date";

test("shows Bangkok time and Buddhist years, also on a phone in New York", () => {
  // The tests run in New York time, where clocks jump on 10 March 2024.
  expect(formatDateTime("2024-03-09T20:25:00Z")).toBe("10 มี.ค. 2567 03:25");
  expect(toTimeInput("2026-12-31T17:05:00Z")).toBe("00:05");
});

test("names today and yesterday in Bangkok", () => {
  const now = new Date("2026-12-29T18:00:00Z");
  expect(formatDayLabel("2026-12-29T17:00:00Z", now)).toBe("วันนี้ 30 ธ.ค.");
  expect(formatDayLabel("2026-12-29T16:59:00Z", now)).toBe("เมื่อวาน 29 ธ.ค.");
  expect(formatDayLabel("2026-12-27T05:00:00Z", now)).toBe("อา. 27 ธ.ค.");
});
