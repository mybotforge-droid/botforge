import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isPastAccrualTime, manilaDateString } from "./bot-accrual";

describe("bot daily accrual (11:59 PM Manila)", () => {
  it("uses same calendar day at 11:59 PM Manila", () => {
    const at1159 = new Date("2026-12-15T15:59:00.000Z");
    assert.equal(manilaDateString(at1159), "2026-12-15");
    assert.equal(isPastAccrualTime(at1159), true);
  });

  it("skips before 11:59 PM on the same day", () => {
    const at1158 = new Date("2026-12-15T15:58:00.000Z");
    assert.equal(manilaDateString(at1158), "2026-12-15");
    assert.equal(isPastAccrualTime(at1158), false);
  });
});