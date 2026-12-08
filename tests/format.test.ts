import { expect, test } from "vitest";
import { formatPaise, parseRupees, todayInIndia } from "@/shared/format";

test.each([
  ["199", 19900],
  ["199.5", 19950],
  ["199.05", 19905],
  [" 0.29 ", 29],
])("parses %s rupees exactly", (text, paise) => {
  expect(parseRupees(text)).toBe(paise);
});

test.each(["", "abc", "-5", "1.999", "1e3", "1,000", "99999999"])("rejects the amount %j", (text) => {
  expect(parseRupees(text)).toBeNull();
});

test("shows amounts in Indian format", () => {
  expect(formatPaise(12345650)).toBe("₹1,23,456.50");
});

test("the day changes at midnight in India, not in UTC", () => {
  expect(todayInIndia(new Date("2026-01-01T18:29:00Z"))).toBe("2026-01-01");
  expect(todayInIndia(new Date("2026-01-01T18:31:00Z"))).toBe("2026-01-02");
});
