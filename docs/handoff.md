# Iteration 02 · Experience design and sensor coverage

13 December 2026 · Local alpha 0.2.0a1. [Earlier handoff](iteration-01.md) contains the original installation plan. Substitute the current version and schema. [Design mandate](../spec/experience-design.md) is now part of the repository.

## What changed

The first preview had an isolated temperature, a static strip of readings and no temporal context. This iteration shares one selection across the overview, observation explorer and station table. The recent archive uses full available days instead. A dedicated wind rose lives beside the main plot on the explorer. Selecting an instrument changes the plot. The large-screen overview fills two rows of supporting instruments. Phones place time controls before the chart and use two compact columns. Compact mode removes the artwork. The concept remains a demo-only static image behind WeatherScene.

| Workstream | Implemented and exercised | Remaining |
|---|---|---|
| Data | Ordered allowlist, configurable numeric channels, rolling columns, missing data and fail-safe replacement | Real WeeWX adapters, multi-backend tests, conversion target audit, incremental files and XTypes |
| Interface | Four hash pages, responsive SVG plots, shared cursor, replay, period windows, comparisons, ranges, wind rose, theme and unit controls | Full localization, persisted time links, arbitrary zoom, all unit groups, downloaded reports |
| Science | Duration weighting, valid hours, end-of-day convention, interval rain, north wrap, physical color anchors | DST repeated-hour labeling, threshold and coverage rules, climate history, almanac, weather classifier |
| Art | Local concept viewer and SVG mark | Licensed Barlow bundle, verified tabular font features, dynamic scene and playground |
| Delivery | Repeated local ZIP, direct-open review file and modular demo | Installer exercise, browser HTTP, long-run profiling, PWA, license and production release |

## How to verify

Use the [README](../README.md) commands. For browser tests provide Playwright 1.62.1 and Chrome. Run `node tests/browser.cjs` for the HTTP path. In this restricted environment use PowerShell `$env:INTERCEPT="1"` first. The test starts a loopback server and intercepts the requests from the preview directory in that mode. Direct-open testing separately loads the standalone HTML from disk.

- Windows, Python 3.12.16 and Node 26.15.0. All 11 Python tests passed, including four tests retained for the prior snapshot helper alongside shared publication and packaging checks. The JavaScript analytic checks passed. These checks do not instantiate WeeWX.
- Chrome 159 checked 390, 768, 1024, 1920 and 2560 widths in both themes. Additional checks include a rose accent, Fahrenheit, compact and sparse configurations, an escaped station name, injected hot/cold/wet end readings, calm direction, keyboard selection, playback control, comparison, seven-day table, telemetry and local HTML. Screenshots are saved to dist. No Firefox, Safari, assistive technology or real HTTP validation yet.
- Visual passes corrected an uneven last row, cramped phone readings, ambiguous multi-day ticks and a sparse layout. Opening a long table could trigger a resize and collapse the table. The fix preserves disclosure state when changing viewport width.
- Two local builds produced extension SHA-256 95382dff9b3d9ba495d64cbd507ba79f84141cb48f7e41a9af22ddcbfb6ca3f1. Fixture JSON is approximately 318 KB uncompressed, much larger than the planned initial payload. A one-file atomic snapshot currently prioritizes consistency over network cost. No station timing claims.

## Next engineering session

1. Test 5.6.0 with a fresh SQLite archive before any real station use. Confirm report binding, exact genBatchRecords bounds, timestamp types, registered conversions, config merge, paths, upgrade and removal. Repeat on MariaDB before claiming support. Verify a correction and a deleted private channel.
2. Split the seven-day columns into immutable local-day chunks with a small current document and manifest published last. Keep the existing browser model as the boundary. Add stale history and explicit DST offsets. The current snapshot is rebuilt on every report.
3. npm registry DNS failed again. Preserve the existing static modules and custom SVG treatment during a future typed Preact/Vite migration. No fabricated dependencies or lockfile. Only Barlow Condensed was available locally. The UI requests regular Barlow by exact local name and falls back to system UI. Verify OFL notices and numeral support before bundling.
4. Keep the design review file separate from the extension. It embeds the concept and synthetic data for offline review. The production ZIP contains neither. Do not distribute artwork or code until licensing is settled. No remote configured or publication authorized.
