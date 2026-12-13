# Iteration 04 · 13 December 2026

**0.4.0a1** is the first package tested through the actual WeeWX extension engine, SQLite manager and standard report engine. No active station or remote repository was touched. Earlier notes in [iteration 03](iteration-03.md) describe the original transport. The dependency kit is now verified.

## Reproduce the local build

The reference run used Windows x64, CPython 3.14.11, WeeWX 5.6.0, PyEphem 4.2.1, Node 26.15.0 and npm 11.21.3. This is a tested combination, not a minimum-version claim. Run in an isolated Python environment. The lock below is Windows CPython 3.14 specific. The kit is a sibling directory and is not included in Git.

```powershell
python -m pip install --no-index --require-hashes --find-links ../weatherprism-inputs/wheels -r requirements-win314.lock
npm ci --offline --cache ../weatherprism-inputs/npm-cache --ignore-scripts --no-audit --no-fund
python scripts/build.py
python -m unittest discover -s tests
node tests/analytics.mjs
python tests/wee_integration.py dist/weatherprism-0.4.0a1.zip
```

This workspace used pip --target dist/runtime and PYTHONPATH pointing at that directory instead of installing globally. The wheel checksums matched the supplied list. Hash-locked resolution was also exercised with pip --dry-run. npm ci used a copy of the supplied cache. The build runs TypeScript and Vite, embeds four Latin Barlow WOFF2 weights, includes Preact and font notices in the station package, and generates the synthetic standalone and modular previews. Preact and TypeScript currently handle the almanac. Existing interactive instruments remain JavaScript and SVG. ECharts is locked but not imported. The standalone preview is for internal review. Keep it with the package notices.

## Installation evidence and limits

The CLI imports Unix-only grp on Windows. The separate-process integration test creates a fresh station from the shipped configuration and uses WeeWX ExtensionEngine directly. Windows alone substitutes WeeWX's non-backup config writer in the disposable test because its backup path reopens an exclusively locked file and calls os.chown. No installed station code is patched. The test verifies two reports, SQLite observations, conversion of temperature, rainfall and pressure, metric speed/rain conversions via the unit service, filtering indoor temperature, copied assets, optional astronomy and cleanup. It checks untouched and customized uninstall separately. Installed defaults resolve to public_html/weatherprism because the installer prepends the global HTML_ROOT. The report starts disabled.

On a disposable Linux station, next verify the normal CLI with `weectl extension install dist/weatherprism-0.4.0a1.zip`, review the [settings](configuration.md), enable the WeatherPrism report and run `weectl report run WeatherPrism`. Check the generated output below the actual HTML_ROOT. Verify upgrade, configuration backup and rollback before `weectl extension uninstall WeatherPrism`. The unmodified section disappears on uninstall. User-added nested configuration survives without the installer keys. Back it up and review the residual section before restarting reports. Review generated public files separately. Do not remove archive data.

## Results and next gates

- 17 Python tests, Node analytical assertions, TypeScript, Vite, the WeeWX integration suite and Playwright Chrome checks passed. Browser tests require Playwright 1.62.1 available to Node and installed Chrome. Set $env:INTERCEPT="1" before running node tests/browser.cjs in this restricted environment. The browser reads built assets through request interception and also opens the standalone file directly. Confirm ordinary HTTP, downloaded files, Firefox and Safari separately.
- Verified regular Barlow equal digit widths at 100px in Chrome. Reviewed overview, mobile, almanac and replay screenshots. Tests include 23/25-hour local dates, polar day/night and equatorial equinox. The instrument is a modeled sky, not a local visibility forecast.
- Two builds matched SHA-256 5da64b41f533a090cf3daf1fa87af3e436cd3398e109b272b4e0ee991de065eb. Vite reported 17.62 kB compressed JavaScript and 93.59 kB compressed CSS including fonts. No station benchmark yet.
- Open work includes Linux CLI and MariaDB, independent almanac comparisons, incremental database reads, full localization, climate history, PWA, final scenery, broader accessibility checks and license approval.
