# Iterations 10 and 13 · Climate and packages · 14 December 2026

WeatherPrism 0.10.0a1. See [methods and archive contract](climate.md), [package and VM steps](packages.md), [station configuration](station-settings.md) and [previous checks](iteration-09.md). The [roadmap](roadmap.md) remains the backlog. This combined pass prioritizes climate exploration and basic packaging. Full integration qualification remains open.

## Local evidence

Windows, Node 26 and Python 3.14 with the isolated WeeWX runtime. Rebuild with `python scripts/release.py --formats zip deb rpm-source` after dependency setup. Then run `python -m unittest discover -s tests`, `npm test` and `python tests/wee_integration.py dist/weatherprism-0.10.0a1.zip`. For browser tests use the previous Playwright setup, INTERCEPT=1 and run browser.cjs, lens.cjs, locale.cjs, media.cjs and pwa.cjs under tests with Node.

- Passed 28 Python tests plus the JavaScript science, localization and climate checks. Includes calendar gap handling, 23/25-hour day weighting, leap dates, threshold boundaries, wind sector assignment and 30-year reference eligibility.
- Chrome passed the above suites with local fixtures. The lens test exercises the April 2024 outage, February leap day, degree base controls and archive drill-down. Captures in dist/lens-* cover 390, 768 and 1440 widths in both themes. These observations are synthetic.
- Installed the ZIP on a disposable WeeWX 5.6.0 SQLite station, regenerated, verified conversions and uninstalled. No live station touched.
- Verified DEB archive structure, control metadata and payload agreement with the RPM source tar. No installed Linux package tools here. WSL access was denied. Binary RPM, native package lifecycle, Linux CLI, systemd, GitHub Actions, MariaDB and upgrades remain untested. Do not equate archive checks with a successful OS installation. Licensing still pending.

Next use clean native VM snapshots. Confirm the full history rebuild cost, upgrade/rollback semantics and external publishing order. Derived-only XTypes, actual night-window indices, solar proxy estimates, provider-specific data and the final dynamic renderer remain outside this build. No change to public release authorization.
