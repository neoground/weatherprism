# Configuring a station

Start with [finding available observations](observation-discovery.md) to check your archive, calculated fields and publish list.

The generator reads the merged skin options. Start with [skin.conf](../skin/skin.conf) in a disposable installation. This example replaces its WeatherPrism section. Keep the generator and asset sections. See [deployment](deployment.md) for the tested Linux setup and report activation. See [station settings](station-settings.md) for the option reference and [examples](../examples) for partial overlays.

```ini
[WeatherPrism]
    public_name = Garden observatory
    time_zone = Europe/Berlin
    publish = outTemp, dewpoint, outHumidity, barometer, windSpeed, windDir, windGust, rain, rainRate, radiation, UV, soilTemp1, soilMoist1, pondTemp, greenhouseCO2, rxCheckPercent
    primary = barometer
    theme = auto
    accent = violet
    density = compact
    [[Sensors]]
        [[[soilTemp1]]]
            label = Orchard soil at 10 cm
            digits = 2
        [[[pondTemp]]]
            label = Pond surface
            unit = °C
            target = degree_C
            kind = temperature
            digits = 1
        [[[greenhouseCO2]]]
            label = Greenhouse carbon dioxide
            unit = ppm
            kind = scalar
            digits = 0
        [[[rxCheckPercent]]]
            section = Station
```

**Publication is an allowlist.** Use exact, case-sensitive archive keys. Do not copy this example without reviewing the sensors. Removing a field from publish removes it from the next successful snapshot unless telemetry discovery also permits it. To withdraw a technical channel, disable telemetry and explicitly list only the remaining permitted fields. Confirm regeneration and clear any public caches. A failed report preserves the previous file. A UI setting never revokes access to JSON. Protect private installations at the web server.

## Adding an observation

1. Confirm a numeric archive column exists. Keys start with a letter and contain only ASCII letters, numbers and underscores. Computed-only XTypes, arrays, string states and live console packets need a separate adapter.
2. Add the ID to publish in the desired order. For supported technical channels you can alternatively opt into [telemetry](station-settings.md). Auto mode places available outdoor temperature, wind speed and interval rain first, then fills up to nine or twelve positions by viewport in publication order, skipping Station channels and readings already covered by the hero. Set instruments for an explicit list. The chart selector includes every present published channel. Station groups technical channels first. Setting section to Station removes a supporting instrument from the environmental list. Dedicated temperature, wind and rain positions use their canonical IDs.
3. See the [observation table](sensors.md) and [registry.py](../bin/user/weatherprism/registry.py) for built-ins and numbered families. Examples include extraTemp12, extraHumid7, leafWet2, leafTemp1, soilTemp3 and soilMoist4. Built-in display labels and decimal places can change. Physical definitions remain fixed.
4. Unknown channels require a unit. Omit target only if stored values already use that unit across the archive. A raw channel rejects mixed WeeWX unit systems. With target, the station must register the observation group and support the requested WeeWX conversion. The operator must verify that the target and displayed unit agree. Missing or invalid conversion fails the report to preserve the previous publication.
5. The default scalar kind displays samples without inferring an aggregation. Use state for discrete dot plots and technical for diagnostic signals. Recognized physical kinds include temperature (°C), humidity (%), pressure (hPa), wind (m/s), direction (° from north), amount (mm per interval), rate (mm/h), solar (W/m²), uv (UVI), soil, height and air. Never mark cumulative counters as interval amounts. Set digits from 0 to 6. Check one known sample, its unit and its chart before enabling a new sensor.

## Visitor preferences

See [language and unit defaults](localization.md) for presets, overrides, translated sensor labels and exports. The independent appearance options are theme (auto, light, dark), density (experience, compact), accent (teal, violet, rose, amber) and primary (a published observation ID). The static preview shares the defaults in fixtures/station.py. Typography uses --wp-font-ui and --wp-font-data in frontend/style.css.

## Almanac

The report starts with almanac = false. To enable it, set almanac = true beside time_zone inside [WeatherPrism] in skin.conf. In weewx.conf the matching nested section is [StdReport] → [[WeatherPrism]] → [[[WeatherPrism]]]. Verify the IANA timezone and station coordinates first. PyEphem and timezone data must be available. Coordinates are used locally. Published events and angles can reveal approximate location. Disabling astronomy requires a successful regeneration and review of cached and remote files. The archive field for outdoor wet-bulb temperature in WeeWX 5.6.0 is outWetbulb.


## Historical publication

Under [WeatherPrism] configure the history independently of the visible instruments.

```ini
    archive_fields = outTemp, rain, windSpeed, windGust, barometer, outHumidity
    archive_revision = 1
```

Only IDs included in both publish and archive_fields are considered. Use archive_fields = none to disable long history while retaining recent data. The six default channels are the initial historical allowlist. Additional supported physical sensors need a registered conversion target. Wind direction is used only for the historical rose when both windDir and windSpeed are allowed. sunshineDur is a dedicated interval-duration input. Both are excluded from scalar charts. Raw untyped channels, states and technical diagnostics are excluded. See [climate inputs](climate.md). Explicitly review publication before enabling the report, especially for custom and indoor channels. A field without valid samples has no numeric aggregates.

First generation reads station history. Subsequent runs rescan the most recent seven calendar days plus the current day or resume earlier after downtime. The boundary year is reconstructed from previous daily summaries and new records. Prior completed years can be reused. Change archive_revision after correcting older records, switching databases, changing units upstream or repairing an old year file. The next full scan regenerates content and keeps identical filenames when possible. Time zone, first timestamp or historical sensor-definition changes also invalidate cached summaries.

Keep a single writer. Verify free space before a full rebuild. New year files must transfer before the current manifest. Confirm that superseded files were deleted on the published host and in caches after permission changes. The generator only deletes matching obsolete filenames referenced in a preceding valid manifest.

## Weather intelligence

In the WeatherPrism section set rain_break_minutes to the required duration of measured zeros separating precipitation events. It accepts integer minutes from 1 to 1440, default 60. Set hemisphere to north, south or unknown and climate_profile to temperate, tropical, arid or neutral. Defaults are unknown and neutral. No station location is inferred from browser settings.

For example, the synthetic Wetterau profile uses north, temperate and 60 minutes. The station package keeps the neutral defaults. To enable sky estimates, publish both radiation and maxSolarRad, enable the almanac, and verify those archive fields contain valid data. For wet-bulb evidence publish outWetbulb. Optional snowDepth and lightning_strike_count are measured channels. These additions never widen the existing allowlist automatically. Computed-only fields require an upstream archive source. See [methods](conditions.md).

## Identity and advanced astronomy

See [header, footer and five-minute publication examples](station-settings.md). The advanced solar-system snapshot requires both almanac = true and extended_almanac = true. Both default to false. The additional angles and event times can reveal precise station location. Only enable them when this is acceptable. The synthetic preview includes the snapshot. Open Almanac at Latest and expand a body or the lunar and seasonal calendar.
