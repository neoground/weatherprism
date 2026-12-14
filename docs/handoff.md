# Iteration 05 · Historical archive and climate

Local alpha 0.5.0a1 · 13 December 2026. Start with [the setup and dependency guide](iteration-04.md) using the new ZIP filename. The [operator guide](configuration.md) explains publication controls and rebuilds. The [API notes](current.md) define coverage, dates, units and calculations.

## Review workflow

Open dist/WeatherPrism.html and select Climate. Compare monthly temperature means or switch to rainfall. April 2024 is hatched because 11–13 April are missing in station time. Selecting the cell opens its daily archive. February 2024 has 29 complete days. The recent October 2026 period has partial coverage, including a half-hour gap. A recent date links back to replay. All displayed history is synthetic. Older fixture readings are hourly and the final week uses ten-minute intervals. The preview does not contact a station.

On a modular deployment the archive loads one year on demand. Climate loads all published year files on entry. The standalone preview embeds them. Historical publication is limited to eligible configured channels. No historical raw mirror is created.

## Verification

Run the README build, Python unit tests, JavaScript analytics and then the following with the dependencies from iteration 04.

```powershell
python tests/wee_integration.py dist/weatherprism-0.5.0a1.zip
python tests/benchmark_archive.py
$env:INTERCEPT="1"
node tests/browser.cjs
```

- 22 Python tests passed, including unequal interval weights, midnight on leap day, DST, overlap rejection, revised backfills and field revocation. Node analytics, strict TSX compilation and Vite passed. The two-year SQLite test used the real WeeWX 5.6.0 extension and report engines. It checked the historic conversion, privacy, incremental mean and unchanged earlier year, then uninstall with and without operator edits. The Windows test-only config writer exception from iteration 04 remains.
- Chrome passed request-intercepted and direct file checks. Tested year and month selection, three absent dates, heatmap navigation, sensor retention, archive replay and leap February. Reviewed mobile and desktop, light and dark, a tablet and the transposed phone grid. HTTP, Linux CLI, upgrade, MariaDB and native download persistence still need independent validation.
- Windows x64, CPython 3.14.11, SQLite via WeeWX Manager and extended schema. Six synthetic fields over 51,394 archive rows. One run measured 2.817 s initial aggregation and publication, 0.080 s repeat (1,019 rows read), 2.491 s explicit rebuild. All three produced identical year references. Aggregate files totaled 1,488,699 bytes. This excludes fixture setup, recent series generation, almanac, network and browser work. It is not a full station performance claim.
- Two extension builds produced SHA-256 f363aeb228c1dba554353b1461a1f35a03b32dc79247970a6511833031584d64. Vite reported 24.85 kB gzip JavaScript and 95.44 kB gzip CSS including fonts.

## Remaining work

Very long stations should eventually publish dedicated climate rollups to avoid fetching all years in Climate. Benchmark memory and compare results against native daily summaries before changing the algorithm. Full localization, configurable climate thresholds, richer distributions, CSV for historical aggregates, PWA, final scenery and licensing remain open. No external publication.

## 0.5.0a2 · Replay links · 14 December 2026

On Overview and Observations, right-click Replay link to copy a fixed view or select a past reading and bookmark the address. The hash stores the Unix end timestamp, channel, window hours and comparison toggle. Scrubbing replaces the current history entry. Latest clears the fixed selection. Links require that exact time and channel. No interpolation or nearest-time substitution occurs on reload. A local file link only works where that file exists.

Use dist/weatherprism-0.5.0a2.zip in the preceding integration command. Passed 22 Python tests, Node analytics, WeeWX SQLite lifecycle and the intercepted Chrome workflow including reload, expired timestamps, revoked sensor and latest recovery. SHA-256 f6eba41792867aa8d4f73067953f67a1518ceb1e9c35b3514b263d4aa99bd2b7.
