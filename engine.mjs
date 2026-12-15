function ok(test, message) {
  if (!test) throw new Error(message);
}
function label(value, field) {
  ok(
    typeof value === "string" &&
      value.trim() === value &&
      value.length > 0 &&
      value.length <= 120 &&
      !/[|\u0000-\u001f]/.test(value),
    field + " must be a nonblank label of at most 120 characters, without edge spaces or pipes",
  );
}
function whole(value, field, min = 0, max = 1000000) {
  ok(
    Number.isSafeInteger(value) && value >= min && value <= max,
    field + " must be a whole number between " + min + " and " + max,
  );
}
function rows(data, table, fields, max, min = 0) {
  ok(
    Array.isArray(data) && data.length >= min && data.length <= max,
    table + " requires " + min + " to " + max + " rows",
  );
  let seen = new Set();
  for (const line of data) {
    for (const name of fields) label(line[name], table + "." + name);
    const id = fields.map((f) => line[f]).join("|");
    ok(!seen.has(id), "Duplicate " + table + " key " + id);
    seen.add(id);
  }
}
function single(data, name = "settings") {
  ok(Array.isArray(data) && data.length === 1, "Provide exactly one row in " + name);
  return data[0];
}

export const example = {
  settings: [{ opening: 100, lag: 1, returnPercent: 58 }],
  hours: [
    { period: "Noon", demand: 70, capacity: 0 },
    { period: "1 pm", demand: 60, capacity: 20 },
    { period: "2 pm", demand: 18, capacity: 35 },
  ],
};
export function analyze({ settings, hours }) {
  const { opening, lag, returnPercent } = single(settings);
  whole(opening, "opening", 0, 1000000000);
  whole(lag, "lag", 1);
  ok(
    Number.isFinite(returnPercent) && returnPercent >= 0 && returnPercent <= 100,
    "returnPercent must be between 0 and 100",
  );
  rows(hours, "hours", ["period"], 720, 1);
  for (const h of hours) {
    whole(h.demand, "demand");
    whole(h.capacity, "capacity");
  }
  // Express the displayed percentage as a decimal fraction before rounding each batch down.
  const [decimal, exponent = "0"] = String(returnPercent).toLowerCase().split("e");
  const digits = decimal.split(".")[1]?.length || 0;
  const numerator = BigInt(decimal.replace(".", ""));
  const denominator = 10n ** BigInt(2 + digits - Number(exponent));
  const returnedCount = (issued, rate) => Number((BigInt(issued) * rate) / denominator);
  function replay(full, rate = numerator, boost = null) {
    const timeline = [];
    let ready = full ? 0 : opening,
      queued = 0,
      required = 0,
      short = 0;
    for (const [i, h] of hours.entries()) {
      const returned = i >= lag ? returnedCount(timeline[i - lag].issued, rate) : 0;
      queued += returned;
      const released = Math.min(queued, boost?.period === h.period ? boost.capacityNeeded : h.capacity);
      ready += released;
      queued -= released;
      const issued = full ? h.demand : Math.min(h.demand, ready);
      ready -= issued;
      short += h.demand - issued;
      required = Math.max(required, -ready);
      timeline.push({ ...h, returned, released, issued, queued, ready, unmet: h.demand - issued });
    }
    return { timeline, required, short };
  }
  const actual = replay(false),
    full = replay(true),
    requiredOpening = full.required;
  // With every request supplied, lagged return batches are fixed. Extra release
  // capacity can only move those same returns forward, never create new cups.
  const capacityOptions = [];
  let earlierPeak = 0;
  for (const [i, h] of full.timeline.entries()) {
    const available = Math.min(1000000 - h.capacity, h.queued);
    function needed(extra) {
      if (!extra) return requiredOpening;
      let ready = h.ready + extra,
        queued = h.queued - extra,
        required = Math.max(earlierPeak, -ready);
      for (let j = i + 1; j < full.timeline.length; j++) {
        const row = full.timeline[j];
        queued += row.returned;
        const released = Math.min(row.capacity, queued);
        queued -= released;
        ready += released - row.demand;
        required = Math.max(required, -ready);
      }
      return required;
    }
    const best = needed(available);
    let minimum = "";
    if (best <= opening) {
      let lo = 0,
        hi = available;
      while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2);
        if (needed(mid) <= opening) hi = mid;
        else lo = mid + 1;
      }
      minimum = lo;
    }
    capacityOptions.push({
      period: h.period,
      capacity: h.capacity,
      extraAvailableAtFullDemand: available,
      bestRequiredOpening: best,
      openingSaved: requiredOpening - best,
      minimumIncrease: minimum,
      capacityNeeded: minimum === "" ? "" : h.capacity + minimum,
      status:
        minimum === ""
          ? "Cannot cover day alone"
          : minimum === 0
            ? "Opening already sufficient"
            : "Single hour can cover day",
    });
    earlierPeak = Math.max(earlierPeak, -h.ready);
  }
  // Shift the exact decimal fraction before rounding batches. Binary
  // floating-point addition near a whole cup must not remove one return.
  const boost = capacityOptions
    .filter((c) => c.minimumIncrease > 0)
    .sort((a, b) => a.minimumIncrease - b.minimumIncrease)[0];
  const fivePoints = denominator / 20n;
  const rates = new Set([
    numerator > fivePoints ? numerator - fivePoints : 0n,
    numerator,
    numerator + fivePoints > denominator ? denominator : numerator + fivePoints,
  ]);
  const returnSensitivity = [...rates].map((rate) => {
    const projected = rate === numerator ? full : replay(true, rate);
    const supplied = rate === numerator ? actual : replay(false, rate);
    const boosted = boost ? replay(true, rate, boost) : null;
    const percent = Number(String(rate) + "e-" + (denominator.toString().length - 3));
    return {
      assumption: rate === numerator ? "Entered" : rate < numerator ? "Lower" : "Higher",
      returnPercent: percent,
      requiredOpening: projected.required,
      extraNeeded: Math.max(0, projected.required - opening),
      unmet: supplied.short,
      trialPeriod: boost?.period ?? "",
      trialIncrease: boost?.minimumIncrease ?? "",
      trialRequiredOpening: boosted?.required ?? "",
      trialCoversDay: boosted ? boosted.required <= opening : "",
    };
  });
  const first = actual.timeline.findIndex((row) => row.unmet > 0);
  return {
    summary: [
      {
        opening,
        requiredOpening,
        extraNeeded: Math.max(0, requiredOpening - opening),
        hasShortage: first >= 0,
        firstShortage: first < 0 ? "None" : actual.timeline[first].period,
        firstShortageRow: first < 0 ? "" : first + 1,
        unmet: actual.short,
      },
    ],
    timeline: actual.timeline,
    capacityOptions,
    returnSensitivity,
  };
}
