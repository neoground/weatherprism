# Iteration 07 · Language and units · 14 December 2026

WeatherPrism 0.7.0a1. The [operator and contributor guide](localization.md) covers language packs, presets, regional defaults, numerical conventions and optional display-unit exports. [Earlier setup](iteration-04.md) describes the verified Windows dependency kit. No new package is required.

## Verification

Run the following after restoring the local dependencies and making the isolated Python runtime and Playwright importable.

```powershell
python scripts/build.py
python -m unittest discover -s tests
npm test
python tests/wee_integration.py dist/weatherprism-0.7.0a1.zip
$env:INTERCEPT="1"
node tests/browser.cjs
node tests/locale.cjs
```

All passed. The Python suite exercised 23 tests. Additional checks covered 232 explicit translation lookups, placeholder consistency, six physical groups, differences versus absolute temperature, Swiss grouping, negative zero, trace rain, DST offsets, unexpected custom units, sensor names, chart geometry and export values. Generated and imported a starter French catalogue with 366 entries in an isolated folder. Only English and German are shipped.

Chrome verified both the modular preview via intercepted requests and the standalone file. Reviewed German/US and German/metric views including navigation, preferences, archive, climate and observation panels. Tested station-supplied German defaults, individual overrides, region changes independent of language, 12/24-hour clocks, persisted settings, reset and replay continuity. The CSV and JSON tests inspect the blob and browser download event. OS-level save persistence is not verified.

WeeWX 5.6.0 with SQLite passed install, report generation, preference propagation, canonical pressure output and uninstall through the extension engine. The Windows test-only configuration backup exception is unchanged. Repeated ZIP builds produced SHA-256 15c49c588ae93dea1745f9c7a58d65d8aced36310fc543d3125f50f81449196a. Vite gzip sizes were 43.06 kB JavaScript and 97.01 kB CSS including bundled Barlow.

## Remaining limits

Language packs target left-to-right interfaces and the shipped Barlow Latin subset. New scripts or more complex plurals need typography, layout and linguistic review. The date/number locale list does not imply additional translated UIs. API and download field names remain stable. The initial loading shell is English until settings are available. No live station, Linux CLI, upgrade, MariaDB or real HTTP validation in this iteration. Offline PWA, final scenery and licensing remain open.
