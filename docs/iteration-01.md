# Maintainer handoff · 13 December 2026

**Next milestone: prove the first clean WeeWX install.** The working path today is synthetic interval → Python projection → atomic JSON → browser. The independent report adapter joins that path before projection. It still needs execution in WeeWX.

## Coverage and ownership

| Area | Evidence today | Next acceptance |
| --- | --- | --- |
| A · data | Tested whitelist, precision, nulls, invalid durations, empty archive and interrupted replacement in bin/user/weatherprism/publication.py | Real SQLite, mixed units, timezone, midnight and missing rows |
| A · station | install.py, skin/skin.conf and report.py written, ZIP contents checked | Confirm extension registration, report lifecycle, manager calls and output tree in WeeWX, then MariaDB |
| A · UI | Static ES module preview, six measurements, automatic light/dark, station time, stale and error states | Port shell to Preact + TypeScript + Vite, pin dependencies and Barlow locally, add DE and explicit themes |
| B · exploration | Deferred | Rolling seven-day retention, shared selected instant, gap policy, ECharts, archive, almanac, station settings and PWA |
| C · science | No analytical claims | Hand-calculated weighted fixtures, vector wind, rainfall coverage, thresholds, climate, custom sensors and exports |
| D · art | Interim SVG mark and replaceable static concept viewer in preview only | Real condition model, isolated playground, layered cottage first, then meadow, lakeside and lookout |
| E · release | Local deterministic ZIP and browser captures | Browser HTTP run, accessibility review, integration matrix, timings, upgrades, CI and license approval |

## First integration session

1. Read the upstream notes in decisions.md. Use a disposable Linux environment with Python 3.12, IANA data and WeeWX 5.6.0 as a candidate. Inspect the installed reportengine, manager, units and extension installer before relying on signatures. Record package versions and hashes. Network restrictions here blocked pip resolution and npm registry DNS. No dependency lock has been verified.
2. Build from the repository root. In an isolated WeeWX installation with a fresh SQLite archive, run `weectl extension install dist/weatherprism-0.1.0a1.zip` and `weectl extension list`. These are planned checks. Inspect the generated StdReport entry before enabling anything. It should be disabled, bound to wx_binding and use a separate public_html/weatherprism directory. Verify the effective root on this installation.
3. Set public_name, time_zone and publish under the report's WeatherPrism subsection. Verify the merged skin configuration. Enable only the disposable report. Generate using `weectl report run WeatherPrism`. Check first record, empty archive, repeated report and timestamp mismatch. Verify 32 °F → 0 °C, 1 inch → 25.4 mm, 1 cm → 10 mm and 36 km/h → 10 m/s. Confirm no indoor fields, credentials or coordinates anywhere. Test a host timezone different from the visitor. Capture exact working commands before writing operator instructions.
4. Serve that output under a prefix and run the normal HTTP test against the fixture separately. Test upgrade, preservation of overrides and `weectl extension uninstall WeatherPrism`. Compare archive contents before and after. Keep NeoWX Material alongside, untouched. Map its branding, unit choices and enabled sensors manually. No template, MQTT or analytics migration. Switch the public link only after independent verification. Roll back via the old link.
5. Introduce the recent series in a separate commit. Use aligned columns and actual durations, trim by elapsed seconds and test 23/25-hour local dates before playback. Publish a manifest last once there are multiple data files.

## Visual and engineering conventions

Use the light/dark surface tokens, independent UI/data font variables and tabular numbers in frontend/style.css. The local font stack is provisional. The illustrated panel is preview-only. WeatherScene receives a host, package ID, epoch seconds, conditions, mode and motion flag. The current renderer ignores weather and motion. Replace its internals without introducing observation inference in artwork. An unavailable illustration must never suppress data. The preview copies the original PNG locally. Do not ship it as observed weather.

## Verification log

Windows, Python 3.12.16, Node 26.15.0, Playwright 1.62.1, Chrome 159.0.8154.59. Run the README build before all checks. Use an environment where Node can resolve Playwright and Chrome is installed.

- `python -m unittest discover -s tests -v` passed 7 tests. Temporary files use dist because this sandbox denied the default temporary path. ZIP CRC, Python compilation and fixture exclusion are packaging checks only.
- `node --check frontend/app.js` and `node --check frontend/scene.js` passed. `node tests/browser.cjs` hit ERR_NETWORK_ACCESS_DENIED on loopback. In PowerShell set `$env:INTERCEPT='1'` and rerun to fulfill requests from dist/preview. That variant passed 390, 768, 1024, 1920 and 2560 widths in both themes. Verified no horizontal overflow, keyboard toggle, Berlin time in a New York browser, withheld rain, null wind, safe station text, stale state and schema rejection. Screenshots are in dist. Reviewed mobile dark and desktop light, then adjusted degree alignment and reran. Real HTTP caching, Firefox, Safari and screen readers remain unchecked.
- Two consecutive builds yielded SHA-256 72cbb0a9ee3aab962db7eaf635a0d630aebd4305cdf2c25993d25abb991ad0a8. Combined app.js and style.css measured 5,472 bytes raw and 2,302 gzip together, excluding HTML, lazy scene, logo and the 3.7 MB preview illustration. No station performance measurement yet.

Treat spec/05-delivery.md as the remaining release checklist. No public release, remote repository or station changes were made.

