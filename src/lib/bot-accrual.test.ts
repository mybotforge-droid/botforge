import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  isPastAccrualTime,
  manilaDateString,
  resolveAccrualDateForRun,
} from "./bot-accrual";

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

  it("Vercel cron at 00:18 Manila credits previous calendar day", () => {
    const early = new Date("2026-12-16T16:18:00.000Z");
    const r = resolveAccrualDateForRun({
      now: early,
      vercelCron: true,
      cronAuthorized: true,
      override: null,
    });
    assert.equal(r.action, "run");
    if (r.action === "run") {
      assert.equal(r.accrualDate, "2026-12-16");
      assert.equal(r.resolvedVia, "vercel_cron_prior_day");
    }
  });

  it("Vercel cron at 23:59 Manila credits same day", () => {
    const at1159 = new Date("2026-12-16T15:59:00.000Z");
    const r = resolveAccrualDateForRun({
      now: at1159,
      vercelCron: true,
      cronAuthorized: true,
      override: null,
    });
    assert.equal(r.action, "run");
    if (r.action === "run") {
      assert.equal(r.accrualDate, "2026-12-16");
      assert.equal(r.resolvedVia, "past_accrual_time");
    }
  });

  it("manual daytime run skips without override", () => {
    const midMorning = new Date("2026-12-16T02:00:00.000Z");
    const r = resolveAccrualDateForRun({
      now: midMorning,
      vercelCron: false,
      cronAuthorized: false,
      override: null,
    });
    assert.equal(r.action, "skip");
  });

  it("authorized cron without x-vercel-cron at 00:18 credits previous day", () => {
    const early = new Date("2026-12-16T16:18:00.000Z");
    const r = resolveAccrualDateForRun({
      now: early,
      vercelCron: false,
      cronAuthorized: true,
      override: null,
    });
    assert.equal(r.action, "run");
    if (r.action === "run") {
      assert.equal(r.accrualDate, "2026-12-16");
      assert.equal(r.resolvedVia, "cron_secret_prior_day");
    }
  });

  it("honors accrual_date override", () => {
    const r = resolveAccrualDateForRun({
      now: new Date("2026-12-16T02:00:00.000Z"),
      vercelCron: false,
      cronAuthorized: false,
      override: "2026-12-10",
    });
    assert.equal(r.action, "run");
    if (r.action === "run") {
      assert.equal(r.accrualDate, "2026-12-10");
      assert.equal(r.resolvedVia, "override");
    }
  });
});