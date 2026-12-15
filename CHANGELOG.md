# Changes

## 0.2.0 · 15 December 2026

Added independent hourly capacity trials with the smallest successful increment and the best attainable opening requirement.

At 1 pm, increasing capacity from 20 to 30 lowers required opening stock from 110 to 100. Extra capacity at 2 pm cannot fix an earlier shortage.

Added lower and higher return-rate trials, including a check of whether the smallest successful one-hour increase still covers demand.

With one hundred cups issued and 29 needed next hour, raising release capacity from 24 to 29 works at a 29 percent return rate. At 24 percent it leaves a five-cup gap.

Added file column mapping, row-level comparisons, redo, sortable results, static HTML reports and CLI comparisons. The original workspace schema is unchanged.

## 0.1.0 · Initial local edition

Estimate the reusable cup stock an event needs when returns arrive in waves and only some cups reenter circulation each hour. Includes offline editing, example inputs, CLI, result exports and automated checks.
