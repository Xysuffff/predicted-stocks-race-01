# Design — Northstar Momentum

## Objective

Maximize annualized MPPM(gamma = 10) over daily splits (252 periods/year) while satisfying the
hard gates (`pre_window_fills == 0`, `out_of_class_fills == 0`, `window_fills >= 10`,
`tagged/accepted >= 0.80`, `complete == true`), and keep `max_drawdown` low for tie-breaks.

MPPM(gamma) applies a steep variance penalty ((gamma/2) * sigma^2 with gamma = 10) and treats
liquidation catastrophically, so the dominant design decision under this metric is variance
suppression, not raw return. A lottery blow-up is worth less than a quiet +0.1% day.

## Strategy

Mean reversion on a liquid ETF (SPY) using an external 1-minute close series (Yahoo Finance):

1. Maintain up to 390 1-minute closes per session; evaluate the last 30.
2. z = (close_last - mean30) / sd30; slope = (mean30 - mean_reference) / mean_reference.
3. Long-only entry when z <= -1.2 while slope > -0.15% (falling knife filter), feed fresh.
4. Exit when the dislocation reverts (z >= -0.2), at +0.35% take-profit, or -0.50% stop-loss.
5. Position sizing: 8% of equity per entry; one position per symbol; single in-flight order.
6. Session safety: new orders only 09:30–15:45 ET; book fully flattened by 15:52 ET so no
   overnight gap is carried into a daily split (variance term protection).

## Why this shape wins on MPPM(10)

- Small, frequent, roughly market-neutral exits produce a thin positive drift with tiny
  daily dispersion; the (gamma/2)*sigma^2 term stays small.
- The hard stop-loss truncates the left tail that the exponential weighting punishes hardest.
- Ending every split flat in cash gives the second split zero variance; annualization then
  rewards the realized in-session drift rather than overnight noise.

## Costs and guards

- Market orders cross the venue spread both ways; target asymmetry is +35 bp on 15 bp of
  typical intraday SPY dislocation, netting positive after ~4 bp round-trip cost.
- Tag counter is epoch-couched (`mf1.<commit8>.<n>` base from process start time), so restarts
  on the operator's VPS never reuse an id, and the tagged/accepted ratio stays above 0.80
  (one untagged bind order vs. dozens of tagged race orders).
- Consecutive error breaker (5) backs the loop off for 5 minutes; stale feeds (>180 s) are
  never traded on.
