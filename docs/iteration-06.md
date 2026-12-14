# Iteration 06 · 14 December 2026

**0.6.0a1** adds replay-safe interpretations, detailed instruments, a precipitation event log and historical rain spells. The [operator guide](configuration.md) describes the new preferences. See [methods](conditions.md) for assumptions, thresholds, missing-data policy and links to background references.

## Reproduce

Use the [Windows offline setup](iteration-04.md) with the current package and lockfiles. The weather logic is TypeScript running over published columns. No new runtime or network service is required. The station publishes optional preferences in the existing schema 3 manifest. The same code works on the self-contained fixture. The natural-language briefing is currently English only.

```powershell
python scripts/build.py
python -m unittest discover -s tests
npm test
python tests/wee_integration.py dist/weatherprism-0.6.0a1.zip
$env:INTERCEPT="1"
node tests/browser.cjs
```

All commands passed using the local target-installed WeeWX 5.6.0 and CPython 3.14.11, Node 26.15.0, Chrome 159 and Playwright 1.62.1. The Python suite contains 23 tests. Additional checks cover north wrap and cancellation, coverage, exact and approximate changes, a barometer reversal, wet-bulb inference, low-light suppression, calendar discontinuities, changes to future readings, three rain events shrinking to one on replay, scene timestamps and sparse sensor publication. The Windows-only config test workaround and browser request interception from iteration 04 remain. The demo has 1,005 synthetic recent rows. Its clear-sky reference is illustrative.

Two station builds matched SHA-256 2a2baf6844966e459e4ca180c4eeb96cf4eb747806e08c1bb1bbf00aec9e7179. Vite reported 33.97 kB gzip JavaScript and 96.82 kB gzip CSS including fonts. These are build measurements, not field performance.

## Review and next work

The static demo art is unchanged. The renderer now receives the selected structured condition object. Preserve the distinction between observations, inference and decoration when replacing it. The rain calendar in Climate uses all published archive dates. It must remain separate from causal highlights in replay. Review thresholds against representative station deployments before relying on them. Pressure labels describe net changes and reversals, not a standardized forecast product. Long histories, wide sensor profiles and very short intervals still need profiling. Linux CLI, upgrade, MariaDB, real HTTP, additional browser engines, full localization, PWA, final scenery and licensing remain open. No live archive or remote repository was changed.
