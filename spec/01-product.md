# Product and experience

## Positioning and audiences

WeatherPrism is a self-contained WeeWX skin and static progressive web application for observing, reliving, understanding and using local weather. It is not a forecast service or a generic monitoring dashboard. The legacy project's organic use by hobbyists, radio amateurs, schools, research institutions and airfields suggests a broad audience; further maritime, agricultural and industrial uses are reported by the founder but not independently verified in this seed. Do not design separate vertical products. Enable these use cases through sensible configuration, custom observations, display modes and open data. Research and document verified deployment examples separately if useful; do not imply endorsement or a client relationship.

## Navigation and information architecture

Keep navigation concise. Suggested destinations: Overview, Observations (or Time Machine), Archive, Climate, Almanac, Station. Merge or reorganize when actual UX warrants it; preserve discoverability and deep links. Settings is a lightweight panel, not a major administration application. Use hash routes or another robust static-host-compatible routing scheme; direct links and browser history must work on a subdirectory deployment without rewrite rules.

### Overview

Show station identity, station-local timestamp and data freshness prominently. Hero combines current temperature, apparent temperature where available, inferred condition text, today's high/low, illustrated scene and concise context. Follow with compact instruments for humidity, dew point, pressure and trend, wind speed/direction/gust, precipitation and rate, solar/UV and other configured observations. Show units, meaningful icons, small trends and extremes where applicable. Show recent observation chart with easy metric switching and period selection. Provide selected almanac summary, weather highlights and optional external radar/webcam panels. Avoid repeating information simply to fill space. Missing capabilities remove irrelevant instruments; missing samples are visibly unavailable rather than hidden as if valid.

### Seven-day weather time machine

Make temporal exploration a defining feature, integrated with current observations rather than an isolated novelty. Users select a point from latest available observation back to seven days earlier. Every instantaneous instrument, scene condition and appropriate solar/lunar context follows the same selected timestamp. Charts share selection and crosshairs; keyboard/touch controls, discrete previous/next observation, jump to day, timeline scrubbing, play/pause and playback speed, and return-to-live are intuitive. Offer convenient 24h, today, yesterday, several days and seven-day scopes without duplicating applications. Show daily and weekly summaries separately from selected instant; label full-period vs elapsed-period values. Historical mode is conspicuous, with actual date and time; never silently snap a historical selection to live after refresh. A direct link restores selection if retained, otherwise explains expiry. Use actual timestamps and nearest valid observations with a visible gap policy; never fabricate readings or extrapolate into the future. Scene selection and activities are deterministic for the same observation. Pause playback and unnecessary animation when hidden. If data is insufficient, gracefully constrain the timeline. No detailed archive replay older than retention window.

### Observation views

Every published observation should be inspectable with meaningful current value, units, recent trend, appropriate chart and available min/max/mean or total, with timestamps for extrema where available. Prominent temperature chart by default, configurable primary metric; switch primary chart by selecting instruments. Support compact sparklines and expanded detailed charts rather than rendering all charts at full size simultaneously. Compare compatible series (e.g. temperature/dew point/apparent temperature) with clear legends and scales. Provide today, yesterday, week and current month/year summaries with sensible calendar boundaries; rolling scopes must be labeled distinctly. Chart selection should synchronize across views where sensible.

### Archive

Browse months and years using a compact date navigator and archive availability index. Month: summary indicators, daily range/mean charts, precipitation totals, wind summaries, solar and additional observations when available, sortable/readable daily table. Year: monthly aggregates and seasonal comparisons; daily aggregates may be loaded when useful from month files. Show partial periods, missing days and coverage. Provide explicit selected-period CSV and JSON downloads with units/metadata, not a full raw database export. Historical illustrations may reflect season and supported aggregate conditions, but must not masquerade as an instantaneous reconstruction. Preserve accessible links to any optional native NOAA reports.

### Climate

Long-term station records, highest/lowest observations with dates, annual/seasonal trends, monthly climatology, temperature thresholds and counts, precipitation comparison, wind roses and heatmaps where supported. Compare like periods, e.g. month-to-date versus comparable elapsed dates. Clearly label reference period, coverage and incomplete years. Offer practical explanations for scientific quantities without overwhelming the interface. An unsupported metric is omitted or explained. This is station-specific climatology, not a global climate analysis or forecast.

### Almanac

Visual solar elevation path, sunrise/set, solar noon, daylight length/change, twilight, moon phase/illumination/rise/set and upcoming phases or seasonal events as available. Additional azimuth, elevation and technical values in expandable details. Respect polar conditions, local dates and capabilities. Basic almanac works without optional extended astronomy dependencies. Do not invent unavailable values.

### Station and open data

Station identity, optional location and elevation, hardware description, mounting/calibration metadata, data interval, archive coverage, generation time, version and observation availability. Show published receiver quality, transmitter/console battery, voltage and other diagnostic metrics in a secondary technical section. These are not default weather headline instruments. Provide API explorer or compact endpoint directory with copyable links, schema documentation, license/attribution, per-period downloads. Never publish private station telemetry or exact coordinates merely because the UI hides them; operator controls publication at generation time.

## Presentation and customization

Use one component library with three presentation presets: Experience (default, scenery and rich instruments), Instrument (dense technical dashboard; scenery compact/disabled), Display (fullscreen, larger readings, autorefresh, suitable for a wall tablet). Presets are configuration, not separate editions. Visitors may override permitted preferences locally. Default dashboard adjusts to available observations and configuration; primary metric, section order and visibility configurable. Support station logo/name, accent scheme, custom stylesheet, two font tokens, language, unit defaults, optional external image panels, scenery visibility/package, motion settings. External panels explicitly configured, lazy-loaded, no tracking by default; safe URL schemes and failure placeholders.

Responsive behavior: mobile uses focused instruments and compact navigation; tablet portrait is rich and readable; landscape tablet is a dashboard; desktop FHD and larger exploit horizontal space with multiple simultaneous instruments/charts and no arbitrary narrow max-width. Avoid horizontal page scrolling; intentional scrollable tables have sticky headers/identifiers where useful. A chart should not need a mouse to be useful. All controls must be keyboard accessible and have accessible names.

## Localization and preferences

English and German as complete initial languages; easy translation contributions using message catalogs. Station locale/timezone distinct from browser locale/timezone. Localized date and number formatting, 12/24h clock, configurable first day of week, translated compass labels and weather facts. Use canonical numeric data and a central conversion registry for display units; settings persist locally. Include temperature C/F/K where sensible, speed km/h/mph/m/s/knots, pressure hPa/inHg/mmHg/kPa, rain mm/in, distance/elevation metric/imperial and observation-specific unit groups. Distinguish absolute temperature and differences. Do not apply generic conversions to unfamiliar custom quantities. Allow station defaults and visitor overrides; downloads explicitly declare units (canonical by default, optionally selected units). Ensure conversions propagate to chart axes, tooltips, thresholds, table headers, highlights and accessibility labels.

## Scope boundaries

No mandatory forecast provider, maps backend, user account, notifications service, AI API, runtime server, multi-station aggregation or external analytics. Optional radar/webcam images or links are enough for v1. No general plugin marketplace, no editor for arbitrary dashboards, no scientific certification. Future scene packages may depict tropical, Asian, arid or specialized aviation environments; v1 is Robin's Retreat only. Do not build these additional packages now. Keep future BreezeBee interoperability in mind without adding speculative complexity.
