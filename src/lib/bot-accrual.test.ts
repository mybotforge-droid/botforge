import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  manilaAccrualDateForScheduledRun,
  manilaDateString,
} from "./bot-accrual";

describe("manilaAccrualDateForScheduledRun", () => {
  it("uses same calendar day at 11:59 PM Manila (Dec 15)", () => {
    const at1159 = new Date("2026-12-15T15:59:00.000Z");
    assert.equal(manilaAccrualDateForScheduledRun(at1159), "2026-12-15");
  });

  it("uses prior day when cron runs just after midnight (grace window)", () => {
    const justAfterMidnightManila = new Date("2026-12-15T16:05:00.000Z");
    assert.equal(manilaAccrualDateForScheduledRun(justAfterMidnightManila), "2026-12-15");
  });

  it("manilaDateString matches accrual date on scheduled run", () => {
    const at1159 = new Date("2026-12-15T15:59:00.000Z");
    assert.equal(manilaDateString(at1159), "2026-12-15");
  });
});