# Architecture and publication contracts

## Integration

Prefer a native Python WeeWX report generator registered by the extension, alongside normal static asset copying. Verify actual registration, installer format, report output paths, configuration merge behavior, supported DB backends and upgrade/uninstall semantics against current upstream. Use WeeWX managers, XTypes and unit services rather than hardcoded direct SQL where possible. If efficient custom SQL is necessary, isolate it and test both SQLite and supported MySQL/MariaDB backends. Do not require Cheetah/Jinja for application rendering; small generated fallback HTML and configuration files may use simple safe rendering. Keep runtime dependencies lean; extended almanac optional. Use station archive as authority; do not create a second observation DB. No writes to archive from report generation.

Frontend: Preact + TypeScript + Vite, ECharts (tree-shaken/lazy-loaded modules as appropriate), SCSS or modern CSS, shared design tokens, Lucide or similarly licensed icons plus custom weather pictograms. Use specialized SVG for small gauges and diagrams. Keep dependencies justified and pinned; build tooling not required on station or host. Bundle fonts, translations, icons, app assets and default scene locally. No mandatory external runtime calls. PWA installability and offline behavior on supported secure origins; regular static site works without service worker on HTTP. No hardcoded root paths; base path and URLs work with FTP/rsync publishing to subdirectories.

## Static data layout (illustrative, refine after research)

```
index.html
manifest.webmanifest
sw.js
assets/                 # hashed compiled assets, local fonts, scene assets
custom.css              # optional operator overrides, preserved on upgrade
 data/                  # relative paths, no server query parameters required
   manifest.json        # versions, generation status, available resources
   station.json         # public metadata and capabilities
   config.json          # safe public presentation configuration
   observations.json    # observation definitions and publication metadata
   current.json         # latest observation, conditions, relevant statistics
   almanac.json         # relevant events, positions/series and capability flags
   recent/index.json    # dates/coverage, detailed retention window
   recent/YYYY-MM-DD.json # native-resolution recent data, station-local date
   periods/today.json   # summary, not redundant raw series
   periods/yesterday.json
   periods/week.json
   periods/month.json
   periods/year.json
   archive/index.json   # coverage and availability
   archive/YYYY/year.json
   archive/YYYY/MM.json # daily aggregates only
   climate/summary.json
   climate/records.json
   climate/heatmaps/... # bounded optional precomputed aggregates
```

Avoid duplicate datasets where references/derived small summaries suffice. Exact filenames and layout are implementation decisions, but document stable endpoints and provide versioned schema. Seven-day detail is a rolling bound, not a promise of exactly seven calendar files (partial days and DST matter). Publish only bounded native-resolution history, with configurable resource limits if necessary. Remove stale detailed files safely, including remote deployment caveats; do not assume FTP/rsync deletes remote files. Do not delete arbitrary operator files. Document manual cleanup and retention policy for hosts where deletion is unavailable.

## JSON data contract

All documents carry schema version or reference a versioned manifest, with station-local timezone (IANA where possible), UTC epoch timestamps in explicitly documented units, generation timestamp, data coverage, interval semantics, units and capability references. Use numeric values, booleans, null and structured facts rather than formatted strings. Never serialize NaN/Infinity. Separate absent observation from null reading; carry quality/coverage as needed. Canonical physical units must be explicit, consistent and derived from WeeWX unit conversion services. Prefer Celsius, hPa, mm, m/s or km/h (choose one canonical speed), degrees, W/m² and standard quantity-specific units; unknown units stay explicit. Preserve source precision; UI display precision is separate. Use column-oriented arrays for time series with aligned timestamps, equal lengths and nulls for missing samples. For irregular intervals document per-record duration or appropriate metadata. Do not assume station records occur every five minutes.

Example, not fixed schema:

```json
{
  "schemaVersion": 1,
  "generatedAt": 1796983500,
  "timeZone": "Europe/Berlin",
  "units": {"outTemp":"degree_C", "barometer":"hPa"},
  "series": {"time":[1796983200,1796983500],"outTemp":[4.2,null],"barometer":[1021.4,1021.5]}
}
```

Define observation registry with stable IDs, WeeWX observation type, unit group, label/translation key, supported aggregation, precision, semantic palette, display component, section, priority, optional sensor metadata and publication flag. Provide reasonable built-ins and custom definitions. Discovery must distinguish schema columns from actually available valid readings and derived XTypes; avoid expensive full history scans each run. Allow operator inclusion/exclusion, including per-sensor publication controls, chart/summary enablement and public station metadata. Derived values and optional features depend on published inputs and privacy policy; avoid accidental disclosure via summaries or API. Treat configuration strings as untrusted display data; escape HTML and JSON safely; avoid executing arbitrary code from public configuration. Do not expose credentials, filesystem paths, internal hostnames or entire WeeWX config.

## Generation lifecycle and performance

Initial generation builds relevant datasets and historical summaries. Subsequent reports update current/recent data and affected periods, use existing daily summaries for efficient history where correct, avoid rewriting immutable assets and historical files, and refresh costly climate products on sensible cadence. Explicit rebuild command or configuration mechanism for corrected/backfilled data, upgrades and historical regeneration; document invalidation strategy including archive edits. Handle empty archive, first run, leap year, DST, gaps, nonstandard archive intervals, partial periods and missing tables. Bound memory and query cost; avoid N queries per observation per day when batched queries or aggregates suffice. Write temporary files on same filesystem and atomically replace; publish manifest last locally; never claim remote FTP/rsync transfer is transactional. Client tolerates transient missing/mismatched resources, retries sensibly, retains last good data and labels stale state. Handle concurrent report execution with appropriate safeguards if needed, not elaborate distributed coordination.

Current observation may lag real time; publish observation timestamp, expected reporting cadence and last successful generation independently. Browser polls lightweight manifest/current data at configurable cadence, avoids unnecessary requests when hidden, uses HTTP validators/cache policy where possible, retries with backoff, preserves selected historical time. No simulated live sensor stream unless explicitly labeled demo. Service worker cache immutable assets and sensible bounded data; online current data network-first or equivalent freshness-conscious strategy, offline clearly labeled with last observation time. Upgrade caches safely; no stale UI/data schema combination. Document server content types, cache headers, compression, HTTPS, CORS and deployment behavior. CORS is not authentication: public files remain directly retrievable. Private deployments protect entire site/API at server level. Optional open-data CORS and download links are convenience, not privacy controls.

## Repository and development

Suggested layout: Python extension/report and analytics modules; `frontend/` app; `skin/` configuration and distributable static assets; `fixtures/` deterministic datasets; `tests/`; `docs/`; scripts/build packaging. Adapt to verified WeeWX packaging conventions. Keep modules cohesive and avoid boilerplate frameworks. Frontend fixture adapter serves identical data contract to production, supports offline local development without WeeWX. Provide representative fixture stations including no solar/UV, custom sensors, diagnostics, missing data, multi-year history, extreme weather and Southern Hemisphere. Ensure fixture mode is visually labeled and never silently substituted in production. A local playground for scene and instrument development is useful; no production debug endpoints exposing secrets.
