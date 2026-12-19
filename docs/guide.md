# WeatherPrism documentation source · 0.29.1

This is the reading order for the station manual and developer reference. Use the linked chapters for the current release. Keep versioned measurements with their fixtures and dates.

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

## System boundaries

WeeWX owns acquisition, unit metadata, the database and scheduling. The [report generator](../bin/user/weatherprism/report.py) opens the selected binding through WeeWX. It reads recent interval ends in (report time − 604800 seconds, report time], converts allowed values and prepares optional astronomy. It reuses recent inputs for the historical pass. Five-minute publication changes the recent display series while historical summaries retain archive precision.

The writer publishes immutable recent blocks and year files before replacing the manifest. The skin also copies a compiled application shell. Serve the resulting tree intact under a single URL prefix. Local filesystem replacement cannot make an external multi-file upload atomic. Keep one writer per output directory. No acquisition credentials or database connection belong on the website.

The browser joins recent columns, selects a station timestamp and computes weather signals locally. Archive loads individual years. Climate uses daily summaries across years. A service worker and a saved recent snapshot provide limited offline access. Scene artwork, astronomy, telemetry and third-party media are optional. The application requires no hosted data service.

## Rules for downstream documentation

- Treat the README as an introduction and this table as the chapter selection. Use the current sections of the package and performance chapters. Preserve older tests as dated evidence only. Keep the founding notes, decisions log, roadmap, handoff, historical iterations and schema 1 and 2 out of current installation instructions.
- Resolve relative links against the source file. Carry the [report example](../packaging/report.conf), [shipping defaults](../skin/skin.conf) and [partial overlays](../examples/) with their correct nesting. Regenerate the sensor table from the same commit as the docs. Use synthetic fixtures for screenshots and API examples.
- Check settings against [validation](../bin/user/weatherprism/settings.py), units against [the registry](../bin/user/weatherprism/registry.py) and wire examples against the modular preview. Preserve the distinctions between operator choices, visitor overrides and data actually published. Distinguish application versions from schema numbers.
