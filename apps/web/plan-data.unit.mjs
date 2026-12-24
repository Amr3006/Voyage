import test from "node:test";
import assert from "node:assert/strict";
import { days, overlaps, estimate } from "./app/plan-data.ts";
test("TC-ITN-001.1 inclusive calendar days across leap day and DST", () => {
  assert.deepEqual(days("2028-02-28", "2028-03-01"), [
    "2028-02-28",
    "2028-02-29",
    "2028-03-01",
  ]);
  assert.equal(days("2027-03-12", "2027-03-18").length, 7);
  assert.equal(days("2027-11-07", "2027-11-07").length, 1);
});
test("TC-ITN-004.1 nested intervals, midnight, touching times and Ideas", () => {
  const stop = (id, startTime, durationMinutes, dayDate = "2027-04-03") => ({
    id,
    startTime,
    durationMinutes,
    dayDate,
  });
  assert.deepEqual(
    overlaps([
      stop("a", "23:45", 45),
      stop("b", "00:20", 10, "2027-04-04"),
      stop("c", "00:30", 10, "2027-04-04"),
      stop("d", "23:50", 5),
      stop("e", "23:50", 45, null),
      stop("f", null, 20),
    ]),
    new Set(["a", "b", "d"]),
  );
  assert.equal(
    overlaps([
      { ...stop("a", "09:00", 60), endTime: "09:30" },
      stop("b", "09:30", 10),
    ]).size,
    0,
  );
});

test("Display estimates in the currency's minor units without floating point", () => {
  for (const [currency, result] of [
    ["JPY", "JPY 42"],
    ["EUR", "EUR 0.42"],
    ["KWD", "KWD 0.042"],
  ])
    assert.equal(estimate({ currency, amountMinor: 42 }), result);
});
