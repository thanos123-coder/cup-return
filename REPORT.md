# Cup Return

Community operations · Product report · Version 0.2.0 · 15 December 2026

**Estimate the reusable cup stock an event needs when returns arrive in waves and only some cups reenter circulation each hour.**

## Who would open it

You manage an event cup pool with 100 ready cups and demand of 70 then 60. If 40 cups return before hour two but only 20 become ready, the second hour falls ten cups short.

## Test extra capacity in one hour

The sample event is ten cups short at 1 pm while twenty returned cups remain in the queue. Cup Return reports how much extra opening stock would cover the day. Organizers also need to know whether a change to one hour’s release capacity could remove that shortage without acquiring more cups.

Added independent hourly capacity trials with the smallest successful increment and the best attainable opening requirement.

Select `capacityOptions` in **Results**. Check minimumIncrease for the smallest rise in that hour’s capacity that would cover the whole day. A blank means changing only that hour cannot suffice. Compare bestRequiredOpening with the current opening quantity.

**Worked example** — At 1 pm, increasing capacity from 20 to 30 lowers required opening stock from 110 to 100. Extra capacity at 2 pm cannot fix an earlier shortage.

## Research and comparison

* [Boomerang Alliance · Event reusables guide](https://boomerangalliance.org.au/industry-guide-transform-your-event-with-reusables/) — The guide relates the quantity needed on site to whether cups can reenter use during the event. An estimate based on attendance alone cannot locate a timing bottleneck.

* [Julie’s Bicycle · Live cups report](https://juliesbicycle.org/wp-content/uploads/2025/09/Live-Cups-Report-v6.pdf#page=18) — The report compares on-site and off-site arrangements under stated audience, contingency and loss assumptions. Capacity can only reduce starting stock when returns are available in time.

A stock allowance is a useful starting estimate. The existing hourly replay goes further by calculating a minimum opening quantity. Comparing feasible increases in one period at a time gives staff a concrete alternative to that inventory increase.

## Design and verification for version 0.2

For each period show how much queued stock could be released sooner, the best resulting opening requirement and the smallest increase that would make the current opening quantity sufficient, when possible.

Precompute returns under full demand with the same lag and rounding as the original model. For each candidate hour replay the queue with its available backlog released up to the input limit. Increasing that hour’s capacity cannot reduce cumulative releases. If the best result suffices, binary search for the smallest successful increment. Reuse the precomputed batches to keep the 720-hour case practical.

**Check this case** — An increase from 20 to 30 at 1 pm reduces the opening requirement from 110 to 100. Increasing only the 2 pm capacity cannot repair an earlier shortfall. With zero returns no extra release capacity can help.

Each trial changes a single hour and assumes the stated return rate. Staff must verify whether the additional release capacity is practical. The calculation does not estimate labor or equipment costs.

**Implementation limits** — Trials assume full demand, fixed return rates and a capacity limit of one million cups per hour. Extra capacity must be feasible for staff.

## Follow-up review

Added lower and higher return-rate trials, including a check of whether the smallest successful one-hour increase still covers demand.

Use returnSensitivity to compare opening stock and unmet demand five percentage points either side of the entered rate, bounded by zero and one hundred. A blank trialPeriod means there is no positive successful increase to retest.

**Regression case** — With one hundred cups issued and 29 needed next hour, raising release capacity from 24 to 29 works at a 29 percent return rate. At 24 percent it leaves a five-cup gap.

The two extra rates are illustrative. Each keeps lag and hourly demand fixed and retests the same capacity increase selected at the entered rate.

## Alternate example · More cups ready at one

Staff can release 30 cups at 1 pm, up from 20. Those cups join 30 already ready, covering all 60 requests and bringing the minimum opening stock down to 100.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `summary` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Check the shortage flag and first row number if a period is named None. Cups waiting in the return queue become usable only after release.

## Why build a separate tool

Run a time-bucket inventory simulation with return lag, losses and ready-for-reuse capacity to compare initial stock requirements and reveal the first unmet issue request.

Try that task with [annulate/smart-reusable-container-system](https://github.com/annulate/smart-reusable-container-system) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`reusable cup system stars:>=1000`](https://github.com/search?type=repositories&q=reusable+cup+system+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`reusable cup system in:name,description,topics stars:1..999`](https://github.com/search?type=repositories&q=reusable+cup+system+in%3Aname%2Cdescription%2Ctopics+stars%3A1..999) returned 2 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`settings`** — One row with opening ready cups, lag as a positive whole number of hours before returns and returnPercent as the expected percentage returning from each issued batch, from 0 to 100.

* **`hours`** — One row per consecutive hour in order with a unique period label, demand in cups requested and capacity as the whole number of returned cups staff can release for reuse that hour.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

At each hour add returns from the batch issued lag hours earlier, rounding down. Release up to capacity from accumulated returns, then fulfill demand from ready stock. Carry both inventories forward. Repeat assuming full demand was served to compute the minimum opening stock from the largest cumulative issue deficit. Use at most 720 hourly rows.

## What to do with the result

Check timeline for issued, returned, queued, ready and unmet cups. Use summary for the first shortage and required opening stock. Raise the lag or lower capacity to test a slower turnaround.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`settings`** — `opening` (number), `lag` (number), `returnPercent` (number)

* **`hours`** — `period` (string), `demand` (number), `capacity` (number)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`summary`** · 1 → 1 rows. `opening`, `requiredOpening`, `extraNeeded`, `hasShortage`, `firstShortage`, `firstShortageRow`, `unmet`.

* **`timeline`** · 3 → 3 rows. `period`, `demand`, `capacity`, `returned`, `released`, `issued`, `queued`, `ready`, `unmet`.

* **`capacityOptions`** · 3 → 3 rows. `period`, `capacity`, `extraAvailableAtFullDemand`, `bestRequiredOpening`, `openingSaved`, `minimumIncrease`, `capacityNeeded`, `status`.

* **`returnSensitivity`** · 3 → 3 rows. `assumption`, `returnPercent`, `requiredOpening`, `extraNeeded`, `unmet`, `trialPeriod`, `trialIncrease`, `trialRequiredOpening`, `trialCoversDay`.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

Expected percentages are estimates. Only staff-approved ready cups belong in capacity. The model supplies no preparation or hygiene instructions.

## Acceptance cases

With a one-hour lag and 58 percent returns, 70 issues yield 40 returns and the example needs 110 opening cups. Zero returns require the entire event demand upfront.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* Lag and capacity together require 110 initial cups
* With no returns the opening stock equals all demand
* Using the predicted minimum covers every request
* Return lag cannot be instantaneous
* Replaying an exported workspace preserves the original rows and result
* Minimum computed stock is just sufficient at several lags and return rates
* An hour called None is distinct from a fully supplied day
* Only the middle hour can close the ten-cup gap
* Absent returns cannot relieve demand, and sufficient opening stock needs no change
* Binary search finds the smallest working increment by direct enumeration
* A five-point drop can erase a successful release increase at the batch threshold

## Pilot before broader release

Compare hourly estimates with actual counts and measure peak stock error and the timing of the first shortage.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
