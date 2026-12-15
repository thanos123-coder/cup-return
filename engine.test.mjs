import { test } from "node:test";
import assert from "node:assert/strict";
import { example, analyze } from "./engine.mjs";

test("lag and capacity together require 110 initial cups", () => {
  const r = analyze(example);
  assert.equal(r.timeline[1].returned, 40);
  assert.equal(r.timeline[1].queued, 20);
  assert.equal(r.timeline[1].unmet, 10);
  assert.equal(r.summary[0].requiredOpening, 110);
  assert.equal(r.timeline[2].returned, 29);
});
test("with no returns the opening stock equals all demand", () => {
  const x = structuredClone(example);
  x.settings[0].returnPercent = 0;
  assert.equal(analyze(x).summary[0].requiredOpening, 148);
});
test("using the predicted minimum covers every request", () => {
  const x = structuredClone(example);
  x.settings[0].opening = 110;
  assert.equal(analyze(x).summary[0].unmet, 0);
  x.settings[0].opening--;
  assert.equal(analyze(x).summary[0].unmet, 1);
});
test("return lag cannot be instantaneous", () => {
  const x = structuredClone(example);
  x.settings[0].lag = 0;
  assert.throws(() => analyze(x), /lag/);
});

test("replaying an exported workspace preserves the original rows and result", () => {
  const copy = structuredClone(example);
  const first = analyze(copy);
  assert.deepEqual(copy, example);
  assert.deepEqual(analyze(JSON.parse(JSON.stringify(copy))), JSON.parse(JSON.stringify(first)));
});
test("minimum computed stock is just sufficient at several lags and return rates", () => {
  const hours = [7, 12, 8, 2, 9, 4].map((demand, i) => ({
    period: String(i + 1),
    demand,
    capacity: i % 2 ? 7 : 2,
  }));
  for (const lag of [1, 2, 3, 7])
    for (const returnPercent of [0, 25, 37.5, 65, 100]) {
      const run = (opening) => analyze({ settings: [{ opening, lag, returnPercent }], hours }).summary[0];
      const needed = run(0).requiredOpening;
      assert.equal(run(needed).unmet, 0);
      assert.ok(run(needed - 1).unmet > 0);
    }
});

test("An hour called None is distinct from a fully supplied day", () => {
  const x = structuredClone(example);
  x.hours[1].period = "None";
  const short = analyze(x).summary[0];
  assert.equal(short.firstShortage, "None");
  assert.equal(short.hasShortage, true);
  assert.equal(short.firstShortageRow, 2);
  x.settings[0].opening = 110;
  const full = analyze(x).summary[0];
  assert.equal(full.hasShortage, false);
  assert.equal(full.firstShortageRow, "");
});

test("Only the middle hour can close the ten-cup gap", () => {
  const r = analyze(example);
  assert.deepEqual(
    r.capacityOptions.map((o) => o.minimumIncrease),
    ["", 10, ""],
  );
  assert.equal(r.capacityOptions[1].capacityNeeded, 30);
  assert.equal(r.capacityOptions[1].bestRequiredOpening, 90);
  assert.equal(r.capacityOptions[2].bestRequiredOpening, 110);
});
test("Absent returns cannot relieve demand, and sufficient opening stock needs no change", () => {
  const x = structuredClone(example);
  x.settings[0].returnPercent = 0;
  assert.ok(analyze(x).capacityOptions.every((o) => o.minimumIncrease === "" && o.openingSaved === 0));
  x.settings[0].opening = 148;
  assert.ok(analyze(x).capacityOptions.every((o) => o.minimumIncrease === 0));
});
test("Binary search finds the smallest working increment by direct enumeration", () => {
  const x = {
    settings: [{ opening: 8, lag: 1, returnPercent: 100 }],
    hours: [7, 4, 3, 5].map((demand, i) => ({ period: "P" + i, demand, capacity: i === 2 ? 6 : 1 })),
  };
  const r = analyze(x);
  for (const [i, o] of r.capacityOptions.entries()) {
    let first = "";
    for (let add = 0; add <= 20; add++) {
      const y = structuredClone(x);
      y.hours[i].capacity += add;
      if (!analyze(y).summary[0].hasShortage) {
        first = add;
        break;
      }
    }
    assert.equal(o.minimumIncrease, first);
  }
});

test("A five-point drop can erase a successful release increase at the batch threshold", () => {
  const hours = [
    { period: "A", demand: 100, capacity: 0 },
    { period: "B", demand: 29, capacity: 24 },
  ];
  const run = (returnPercent) => analyze({ settings: [{ opening: 100, lag: 1, returnPercent }], hours });
  const rows = run(29).returnSensitivity;
  assert.deepEqual(
    rows.map((t) => [t.returnPercent, t.trialIncrease, t.trialRequiredOpening, t.trialCoversDay]),
    [
      [24, 5, 105, false],
      [29, 5, 100, true],
      [34, 5, 100, true],
    ],
  );
  assert.deepEqual(
    run(0).returnSensitivity.map((t) => t.returnPercent),
    [0, 5],
  );
  assert.deepEqual(
    run(100).returnSensitivity.map((t) => t.returnPercent),
    [95, 100],
  );
  assert.deepEqual(
    run(28.1).returnSensitivity.map((t) => t.returnPercent),
    [23.1, 28.1, 33.1],
  );
  assert.equal(run(1e-310).returnSensitivity[1].returnPercent, 1e-310);
});
