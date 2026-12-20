# WeatherPrism manual · 1.1.0

Start with deployment for a new station or the reading guide to explore an existing one. For changes between versions see the [changelog](../CHANGELOG.md).

| Audience | Chapter | What the reader can do |
|---|---|---|
| Operator | [Requirements and deployment](deployment.md) | Choose an installer, generate the first report, verify updates and recover a station |
| Operator | [Configuration](configuration.md) and [station settings](station-settings.md) | Merge a report, limit publication, set the cadence and configure media |
| Operator | [Find measurements](observation-discovery.md) and [observation reference](sensors.md) | Check case-sensitive IDs, unit conversions, precision, telemetry and historical eligibility |
| Visitor | [Reading the station](reading.md) | Follow live data, replay a shower and interpret gaps |
| Visitor | [Language and units](localization.md) | Change regional formats, measurement groups and export units |
| Analyst | [Observation methods](conditions.md) and [climate methods](climate.md) | Interpret estimates, evidence windows, rankings and completeness |
| Developer | [Static API](current.md) | Read the live manifest, recent blocks, daily summaries and optional astronomy |
| Developer | [Scene authoring](scene-authoring.md) | Prepare a scenery package, inspect weather inputs and use the lab |
| Maintainer | [Package builds](packages.md) and [performance](performance.md) | Rebuild release artifacts, reproduce measurements and diagnose slow updates |

For contributors, see [development setup](../CONTRIBUTING.md), [maintenance](handoff.md), [project direction](roadmap.md), [artwork and branding](../ARTWORK.md) and [security](../SECURITY.md).

## System boundaries

WeeWX owns acquisition, unit metadata, the database and scheduling. The [report generator](../bin/user/weatherprism/report.py) opens the selected binding through WeeWX. It reads recent interval ends in (report time − 604800 seconds, report time], converts allowed values and prepares optional astronomy. It reuses recent inputs for the historical pass. Five-minute publication changes the recent display series while historical summaries retain archive precision.

The writer publishes immutable recent blocks and year files before replacing the manifest. The skin also copies a compiled application shell. Serve the resulting tree intact under a single URL prefix. Local filesystem replacement cannot make an external multi-file upload atomic. Keep one writer per output directory. No acquisition credentials or database connection belong on the website.

The browser joins recent columns, selects a station timestamp and computes weather signals locally. Archive loads individual years. Climate uses daily summaries across years. A service worker and a saved recent snapshot provide limited offline access. Scene artwork, astronomy, telemetry and third-party media are optional. The application requires no hosted data service.

## Reference files

Use the [report example](../packaging/report.conf), [shipping defaults](../skin/skin.conf) and [partial overlays](../examples/) for the correct section nesting. The [validator](../bin/user/weatherprism/settings.py) defines accepted settings. The [registry](../bin/user/weatherprism/registry.py) supplies observation definitions. Run `python scripts/sensor_reference.py` after changing the registry.

For migration from another skin, keep the existing WeeWX binding and create a separate report and output directory. Transfer the station identity, time zone and publication list explicitly. Compare timestamps and units before switching the public URL. Retain the previous report directory for rollback. See [deployment](deployment.md) for upgrades.
