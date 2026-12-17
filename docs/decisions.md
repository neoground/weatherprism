# Engineering decisions

The [current guide](guide.md) supersedes the original proposals below. The project adopted MIT for code, a static schema 3 manifest, separate immutable recent and annual files, and a seven-day replay limit. Linux build and runtime requirements are recorded in [deployment](deployment.md). Optional artwork has separate licensing considerations.

## Foundation · 13 December 2026

## What we are building first

One station, one report, one latest archive interval. Prove the path from an explicit sensor allowlist to a page hosted below a prefix. Keep the fixture out of the installation. Next prove an actual install against a disposable SQLite archive before adding a second dataset. Never modify a live station to develop this project.

## Upstream review

- [WeeWX releases](https://pypi.org/project/weewx/) listed 5.6.0. Target that release on Python 3.12 first. The [developer notes](https://www.weewx.com/docs/latest/devnotes/) and [generator list](https://www.weewx.com/docs/5.1/reference/skin-options/generators/) inform a report generator plus CopyGenerator. [Extension workflow](https://weewx.com/docs/latest/utilities/weectl-extension/) is the acceptance path. Documentation versions differ. The tagged source and installer must be checked locally before asserting compatibility. No tested minimum yet.
- [Units](https://www.weewx.com/docs/latest/reference/weewx-options/stdconvert/) differ even among metric stations. Convert each permitted field via the upstream service. Do not copy entire rows, assume rain is mm or average wind bearings. Reserve XTypes for explicitly selected derived observations. Before using daily summaries verify duration weights, day-end attribution, coverage and corrections against raw intervals. Run the station process in station time and pass an explicit IANA zone to Intl. Check both DST transitions. [Almanac](https://www.weewx.com/docs/customizing.htm) must distinguish optional PyEphem features from basic availability.
- [NeoWX Material](https://github.com/neoground/neowx-material) established translated, customizable instruments and zoomable charts. [Issues](https://github.com/neoground/neowx-material/issues) include missing soil moisture, ET rounding, hemispheres, refresh and upgrades. Preserve raw precision, separate absent and null, test south-of-equator dates and validate upgrades. [Pull requests](https://github.com/neoground/neowx-material/pulls) include luminosity (#86), ET (#73), wind tooltip (#24), language changes and dependency updates. Prefer registry-driven charts, shared translations and a small locked build. Defer MQTT. Exclude analytics. The fork listing was inaccessible. Inspect contributor branches before describing any fork as maintained. No legacy code or assets imported.
- [Preact JSX](https://preactjs.com/guide/v10/typescript/), [Vite](https://vite.dev/guide/), [ECharts](https://echarts.apache.org/handbook/en/basics/import/) remain the production plan. Start with directly executable modules at the static publication boundary while npm is unavailable. Replace the preview shell with Preact, set Vite base to ./ and lazy-load charts. Keep the wire contract and scene inputs. Use [Intl](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat) for explicit timezone formatting.
- Propose GPL-3.0-only for project code pending maintainer approval. Original concept PNGs are design references, excluded from station bundles. Review redistribution, font and dependency notices before any public release. No name clearance assumed.


## 14 December · Linux continuation

Keep schema 3 and the existing Python generator, static site and mixed JavaScript/Preact frontend. The Linux release derives all payloads from the ZIP. [Package evidence](packages.md) corrects the missing DEB directories and records upstream layout differences. [Benchmarks](performance.md) motivate report-local unit metadata reuse, one-year serialization, weekly buffered queries, copy_once and heartbeat-only refresh handling. See [current handoff](handoff.md) for what remains unverified.
