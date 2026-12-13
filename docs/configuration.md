# Configuring a station

The generator reads the merged skin options. Start with [skin.conf](../skin/skin.conf) in a disposable installation. This example replaces its WeatherPrism section. Keep the generator and asset sections. Real WeeWX installation and merge behavior still require verification.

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

**Publication is an allowlist.** Use exact, case-sensitive archive keys. Do not copy this example without reviewing the sensors. Removing a field from publish removes it from the next successful snapshot. Confirm regeneration and clear any public caches. A failed report preserves the previous file. A UI setting never revokes access to JSON. Protect private installations at the web server.

## Adding an observation

1. Confirm a numeric archive column exists. Keys start with a letter and contain only ASCII letters, numbers and underscores. Computed-only XTypes, arrays, string states and live console packets need a separate adapter.
2. Add the ID to publish in the desired order. Configuration alone never adds a value. The first six or eight supporting instruments follow this order. The chart selector includes every present published channel. Station groups technical channels first. Setting section to Station removes a supporting instrument from the environmental list. Dedicated temperature, wind and rain positions use their canonical IDs.
3. See [registry.py](../bin/user/weatherprism/registry.py) for built-ins and numbered families. Examples include extraTemp12, extraHumid7, leafWet2, leafTemp1, soilTemp3 and soilMoist4. Built-in display labels and decimal places can change. Physical definitions remain fixed.
4. Unknown channels require a unit. Omit target only if stored values already use that unit across the archive. A raw channel rejects mixed WeeWX unit systems. With target, the station must register the observation group and support the requested WeeWX conversion. The operator must verify that the target and displayed unit agree. Missing or invalid conversion fails the report to preserve the previous publication.
5. The default scalar kind displays samples without inferring an aggregation. Use state for discrete dot plots and technical for diagnostic signals. Recognized physical kinds include temperature (°C), humidity (%), pressure (hPa), wind (m/s), direction (° from north), amount (mm per interval), rate (mm/h), solar (W/m²), uv (UVI), soil, height and air. Never mark cumulative counters as interval amounts. Set digits from 0 to 6. Check one known sample, its unit and its chart before enabling a new sensor.

## Visitor preferences

Station defaults are theme (auto, light, dark), density (experience, compact), accent (teal, violet, rose, amber) and primary (a channel ID). Compact suppresses the scene. The preview uses the same keys in fixtures/station.py. Visitors can override appearance, temperature and speed in Preferences. Choices persist in local storage by path when supported. Clear site storage to return to defaults. Color ramps use canonical measurements independently of preferences. Typography uses --wp-font-ui and --wp-font-data in frontend/style.css. Rebuild after stylesheet edits.

## Almanac

The 0.4.0a1 report starts with almanac = false. To enable it, set almanac = true beside time_zone inside [WeatherPrism] in skin.conf. In weewx.conf the matching nested section is [StdReport] → [[WeatherPrism]] → [[[WeatherPrism]]]. Verify the IANA timezone and station coordinates first. PyEphem and timezone data must be available. Coordinates are used locally. Published events and angles can reveal approximate location. Disabling astronomy requires a successful regeneration and review of cached and remote files. The archive field for outdoor wet-bulb temperature in WeeWX 5.6.0 is outWetbulb.

