# Cup Return

Estimate the reusable cup stock an event needs when returns arrive in waves and only some cups reenter circulation each hour.

You manage an event cup pool with 100 ready cups and demand of 70 then 60. If 40 cups return before hour two but only 20 become ready, the second hour falls ten cups short.

## Test extra capacity in one hour

Added independent hourly capacity trials with the smallest successful increment and the best attainable opening requirement. At 1 pm, increasing capacity from 20 to 30 lowers required opening stock from 110 to 100. Extra capacity at 2 pm cannot fix an earlier shortage.

Added lower and higher return-rate trials, including a check of whether the smallest successful one-hour increase still covers demand.

![Cup Return offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `capacityOptions` in Results. Check minimumIncrease for the smallest rise in that hour’s capacity that would cover the whole day. A blank means changing only that hour cannot suffice. Compare bestRequiredOpening with the current opening quantity.

Use returnSensitivity to compare opening stock and unmet demand five percentage points either side of the entered rate, bounded by zero and one hundred. A blank trialPeriod means there is no positive successful increase to retest.

Trials assume full demand, fixed return rates and a capacity limit of one million cups per hour. Extra capacity must be feasible for staff. The two extra rates are illustrative. Each keeps lag and hourly demand fixed and retests the same capacity increase selected at the entered rate.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**More cups ready at one** — Staff can release 30 cups at 1 pm, up from 20. Those cups join 30 already ready, covering all 60 requests and bringing the minimum opening stock down to 100.

Choose **Compare examples** to load the second case and inspect `summary`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Check the shortage flag and first row number if a period is named None. Cups waiting in the return queue become usable only after release.

## Input reference

- **`settings`** · One row with opening ready cups, lag as a positive whole number of hours before returns and returnPercent as the expected percentage returning from each issued batch, from 0 to 100.
  
  Headers — `opening`, `lag`, `returnPercent`
- **`hours`** · One row per consecutive hour in order with a unique period label, demand in cups requested and capacity as the whole number of returned cups staff can release for reuse that hour.
  
  Headers — `period`, `demand`, `capacity`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `summary` · 1 sample rows
- `timeline` · 3 sample rows
- `capacityOptions` · 3 sample rows
- `returnSensitivity` · 3 sample rows

First row of `capacityOptions` from the included example

```json
{
  "period": "Noon",
  "capacity": 0,
  "extraAvailableAtFullDemand": 0,
  "bestRequiredOpening": 110,
  "openingSaved": 0,
  "minimumIncrease": "",
  "capacityNeeded": "",
  "status": "Cannot cover day alone"
}
```

Check timeline for issued, returned, queued, ready and unmet cups. Use summary for the first shortage and required opening stock. Raise the lag or lower capacity to test a slower turnaround.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv capacityOptions
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace settings=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `cup-return --demo`. Remove it with `npm uninstall --global cup-return`.

## Method and limits

At each hour add returns from the batch issued lag hours earlier, rounding down. Release up to capacity from accumulated returns, then fulfill demand from ready stock. Carry both inventories forward. Repeat assuming full demand was served to compute the minimum opening stock from the largest cumulative issue deficit. Use at most 720 hourly rows.

Expected percentages are estimates. Only staff-approved ready cups belong in capacity. The model supplies no preparation or hygiene instructions.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
