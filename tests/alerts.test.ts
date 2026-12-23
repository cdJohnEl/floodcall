import { describe, expect, test } from "vitest";
import { callDays, dayLabel, levelSeries, liveLevel, rawLevel, risk, statusOn, thresholdCertainty } from "@/lib/alerts";
import { callsByPoint, communities, communityById, households, pointById, points } from "@/lib/data";

const T = [100, 200, 300];
describe("alert level", () => {
  test("starts exactly on the line", () => expect([99, 100, 200, 300].map((f) => rawLevel(f, T))).toEqual([0, 1, 2, 3]));
  test("rises at once, falls after three calm days", () => expect(levelSeries([50, 210, 150, 150, 210, 150, 150, 150, 50, 50, 50], T)).toEqual([0, 2, 2, 2, 2, 2, 2, 1, 1, 1, 0]));
  test("Watch never triggers calls", () => expect(callDays([0, 1, 1, 0])).toEqual({ warning: null, danger: null }));
  test("Danger straight from calm still calls", () => expect(callDays([0, 3])).toEqual({ warning: 1, danger: 1 }));
});
describe("certainty", () => {
  const pct = [Array.from({ length: 51 }, (_, i) => 100 + i * 2)];
  test("is the share of estimates below the flow", () => { expect(thresholdCertainty(150, 1, pct)).toBeCloseTo(0.5, 1); expect(thresholdCertainty(90, 1, pct)).toBe(0); expect(thresholdCertainty(500, 1, pct)).toBe(1); expect(thresholdCertainty(150, 0, pct)).toBeNull(); });
});
describe("live rule", () => {
  test("needs half of the forecasts", () => {
    const m = (hi: number) => Array.from({ length: 50 }, (_, i) => [50, i < hi ? 250 : 60]);
    expect(liveLevel(m(24), T).level).toBe(0); expect(liveLevel(m(25), T)).toMatchObject({ level: 2, count: 25, total: 50 });
  });
  test("fires when the river is already there", () => expect(liveLevel([[310, 90]], T).level).toBe(3));
});
describe("2022 at Lokoja", () => {
  const p = pointById[communityById.lokoja.point], d = callsByPoint[p.id];
  test("Warning on 14 September and Danger on 24 September", () => { expect(dayLabel(d.warning!)).toBe("14 September 2022"); expect(dayLabel(d.danger!)).toBe("24 September 2022"); });
  test("thresholds match the stored history (Gumbel, L-moments, 1997 to 2021)", () => {
    for (const q of points) {
      const x = Object.entries(q.annual).filter(([y]) => +y <= 2021).map(([, v]) => v).sort((a, b) => a - b), n = x.length;
      const b0 = x.reduce((a, b) => a + b) / n, b1 = x.reduce((s, v, i) => s + v * i, 0) / (n * (n - 1)), sc = (2 * b1 - b0) / Math.LN2, loc = b0 - 0.57721566 * sc;
      expect(n).toBe(25);
      [2, 5, 20].forEach((t, i) => expect(Math.abs(loc - sc * Math.log(-Math.log(1 - 1 / t)) - q.thresholds[i])).toBeLessThan(2));
    }
  });
});
describe("household state", () => {
  const h = households.find((x) => x.id === "lokoja-2")!, days = { warning: 10, danger: 20 };
  test("grey, amber, then an answer", () => { expect(statusOn(9, days, h, {}).status).toBe("not_called"); expect(statusOn(10, days, h, {}).status).toBe("called"); expect(statusOn(11, days, h, {}).status).toBe("needs_help"); });
  test("a real key press beats the simulated answer and carries into Danger", () => { const p = { "lokoja-2:warning": { key: "heard" as const, day: 10 } }; expect(statusOn(12, days, h, p)).toMatchObject({ status: "heard", real: true }); expect(statusOn(25, days, h, p).status).toBe("heard"); });
  test("asking for help is never lost on the day Danger starts", () => expect(statusOn(20, days, h, {}).status).toBe("needs_help"));
  test("helped households leave the list", () => expect(statusOn(15, days, h, {}, 14).status).toBe("helped"));
  test("risk goes up with every need", () => { const base = { ...h, disabled: 0, elderly: 0, children: 0, boat: true, safe_km: 1 }; expect(risk(base, 2).score).toBe(0); expect(risk({ ...base, disabled: 1, elderly: 1, children: 9, boat: false, safe_km: 6 }, 3).score).toBe(19); });
});
describe("seed data", () => {
  test("every community has a river cell within 15 km and higher ground", () => { expect(communities.length).toBeGreaterThanOrEqual(30); for (const c of communities) { expect(pointById[c.point]).toBeTruthy(); expect(c.snap_km).toBeLessThanOrEqual(15); expect(c.safe.gain_m).toBeGreaterThan(0); } });
  test("every household belongs to a community and has a unique id", () => { expect(new Set(households.map((h) => h.id)).size).toBe(households.length); for (const h of households) expect(communityById[h.community]).toBeTruthy(); });
});
