# Station settings reference

The extension installs disabled. Start from [skin.conf](../skin/skin.conf). For a specific station put overrides in the existing report stanza of weewx.conf. Do not copy duplicate section headers into an existing stanza. The following example retains the disabled state for review.

```ini
[StdReport]
    [[WeatherPrism]]
        enable = false
        [[[WeatherPrism]]]
            public_name = Orchard station
            time_zone = Europe/Berlin
            description = "Garden, west slope"
            language = de
            primary = barometer
            instruments = outTemp, outHumidity, radiation, UV
            [[[[Webcam]]]]
                enabled = true
                source = media/garden.jpg
                label = West garden
                label_de = Westgarten
                alt = Camera facing west over the orchard
                alt_de = Blick nach Westen über die Obstwiese
                refresh_seconds = 300
            [[[[Radar]]]]
                enabled = true
                animated = true
                source = media/radar.gif
                poster = media/radar.png
                attribution = Example operator
                link = https://example.org/
                refresh_seconds = 600
```

Skin configuration uses two fewer bracket levels. The [six profiles](../examples) are partial skin overlays, not standalone installations. Merge one into fresh defaults and review the allowed fields. Keep Generators and CopyGenerator intact. The generator does not copy custom media. Provision the files separately under the published station directory. Never point them at protected resources.

## Precedence and publication

WeeWX merges the report over the skin defaults. The generator reads the merged WeatherPrism section, checks known values and projects selected fields into public JSON. The browser applies saved visitor choices over station defaults for language, region, clock, units, downloads and appearance. Restore station defaults in Preferences to retest changes. Navigation and publication remain operator decisions. Chart period and comparison initialize on load. A replay URL can override them.

- public_name and time_zone map to station and timeZone. UTC is the shipping default. Set an IANA zone before the first historical build. description, location, owner, website and logo are optional public identity fields. Quote any text containing commas. The WeatherPrism application identity stays visible.
- publish lists individually permitted channels. The optional telemetry switch also permits discovery of [known technical fields](sensors.md). archive_fields further restricts long history. No display option revokes JSON access. Review existing files, other hosts and cached copies when withdrawing previously public data. See [sensor and archive rules](configuration.md) for registry metadata, conversion targets, archive_revision and corrections.
- pages sets order and visibility. Include overview and observations for replay. station, archive, climate and almanac are optional. Climate needs Archive. Almanac and Climate also require the corresponding data. Hiding a page does not disable generation.
- primary selects the lead reading and initial chart. If absent, the display falls back to available observations. A rain primary is interval rain. The dedicated rain summary normally shows the observed daily sum. instruments controls the supporting list on Overview only. Use auto for responsive selection, none to omit it, or unique published IDs in display order. Explicit lists can include telemetry. Absent archive columns are skipped. Data for available channels remains selectable in charts.
- chart_hours accepts 3, 24 (default), 72 or 168. compare defaults to false and applies only to compatible pairs. refresh_seconds accepts 15–3600 with default 60. stale_intervals accepts 1–48 with default 2, multiplied by the last published interval. These are browser settings and cannot change the WeeWX archive cadence.
- theme accepts auto, light or dark. density accepts experience or compact. accent accepts teal, violet, rose or amber. [Localization](localization.md) covers language, region, clock, preset, per-group units and downloads. Keep settings.py choices aligned with frontend/locale.ts when extending profiles. Unknown language codes with valid syntax fall back to the available frontend choices.
- almanac defaults to false. hemisphere, climate_profile and rain_break_minutes feed [weather analysis](conditions.md). Station coordinates are not passed as identity fields. Computed sky positions can reveal approximate location.
- scene_package defaults to robins-retreat. Locations rotate automatically on three-hour archive boundaries. Manual selection is confined to the lab. scene_mode defaults to none and limits visitor choices to animated, static or none. The legacy off setting maps to none.
- scene_wildlife defaults to true. Set false to suppress decorative visits without affecting Robin, weather or the base animation.
- scene_minutes accepts whole minutes from 5 through 60. The default is 30. This anchors painted lighting in both views. Rain, fog, wind and snow respond to the selected reading after scrubbing settles. Publication, polling and logging have independent schedules. Measurements retain full published precision.
- See [scene authoring](scene-authoring.md) for the artwork paths, component inputs and local renderer example.
- telemetry = false by default. Set telemetry = true in [WeatherPrism] in skin.conf or the report’s [[[WeatherPrism]]] override to publish known technical channels with readings in the recent seven days. These are public JSON and appear on Station, outside the automatic Overview selection. For a narrower list leave telemetry off and add individual names to publish. The registry recognizes txBatteryStatus without a custom unit, sensor battery codes, batteryStatus1–8, signal1–8, reception and supported voltages. Zero is a reading. Consult the driver for code meanings.

## Media lifecycle

Webcam and Radar are independent. Both default to disabled. Disabled sections omit all URLs from the manifest. Enabled slots appear in preferences.media under their case-sensitive names. The API uses source, refresh in seconds, optional attribution and link, label and alt with optional language suffixes such as _de. A poster indicates user-started animation. Set animated = true only for Radar and supply a distinct still poster. Supply a genuine still for all non-animated sources. Formats depend on browser image support. No live video, HTML embeds or provider integrations.

The slots appear only on Overview while following Latest with a successful report. They can still show current imagery when a station report is old. Loaded indicates browser image load time displayed in the station zone, never capture time. The camera and radar do not contribute to condition inference. Selecting any historical interval, even the final sample, removes both slots. Leaving the viewport stops playback. Returning shows the still again. Images time out after 15 seconds and retry at their configured interval (30–86400 seconds, default 300, shipped radar override 600). Motion always requires an explicit action.

Ordinary same-origin URLs without a query receive a wp_frame parameter. External URLs and existing queries remain unchanged and depend on provider cache headers. Use public HTTPS or station-relative paths, no credentials or private tokens. The browser requests media directly and suppresses the referrer. Providers may see visitor IP addresses. Review consent, attribution, image rights, allowed refresh rates and hosting policy. Offline snapshots omit media settings and logo. The worker does not precache custom media. Browser HTTP caches remain independent.

## Diagnostics

Check generator logs for WeatherPrism paths. Unknown keys generate warnings. Invalid known selections, unsafe URLs and invalid precision stop generation before replacing the current report. A missing published archive column logs a warning on a nonempty archive. A column containing only missing values differs from a missing column. Check case, data binding, schema, unit registration and recent samples. A failed generation can leave earlier public files online. Regenerate and verify the actual manifest and browser output after each change.

### Reading Station

Station uses the same validated series as the instruments. The first column stays visible during horizontal scrolling. The time control limits diagnostics through the selected interval. The generation time always refers to the whole publication. Select Latest to assess current coverage.

* Retained span starts at the beginning of the first retained interval and ends at selection. The table counts numeric values, including zero, against recorded rows. Valid hours sum their actual durations. Archive gaps are elapsed span minus recorded duration, in minutes. This detects interior outages, without guessing how much data predates retention or follows the last row. No assumed sample frequency or DST adjustment enters this elapsed-time calculation.
* Last reported shows the selection clock for a present value, the last available timestamp with UTC offset for an earlier reading, or unavailable. The selected value remains missing after a dropout. The Unchanged annotation requires at least six contiguous hours of exactly equal, finite temperature or pressure across multiple intervals. Nulls and gaps break the run. Resolution, shelter and stable conditions can all yield flat readings. There is no fault score.
* Reception and voltage appear only when permitted and present. Add rxCheckPercent and consBatteryVoltage to the existing publish list only after review. Voltage thresholds depend on hardware. Archive fields can originate in hardware, drivers or upstream calculations. The row alone cannot establish that provenance. Context estimates follow [the separate inference methods](conditions.md). Station reports descriptive availability, without certifying physical validity.
* For stale data compare generatedAt with the last chunk end, then check report logs, host time, binding, unit errors, directory ownership and HTTP revalidation. A fresh generation with old observations calls for checking ingestion. A stale generation despite new archive records calls for checking report execution or transfer. Failed generation can leave an older, internally consistent site.

## Header and footer

The page title follows the localized view, public_name and WeatherPrism. The latest status uses the final published interval end in time_zone with the UTC offset. The synthetic label comes only from the demo flag. Refresh is available near the station name while following a hosted report. Historical selections stay pinned.

The footer defaults to © followed by owner or public_name. Set copyright to replace that text. Each optional `{year}` inserts the current calendar year in the station time zone using the visitor device clock when settings are applied. Replay dates do not change it. Set either or both numbered pairs below under the WeatherPrism options. Each pair needs both fields. URLs follow the station-relative or public HTTPS policy. The links do not create the destination pages.

```ini
location = "Munich, Germany"
location_de = München
copyright = © 2018–{year} Orchard Observatory
footer_label_1 = Imprint
footer_url_1 = imprint.html
footer_label_1_de = Impressum
footer_url_1_de = impressum.html
footer_label_2 = Privacy
footer_url_2 = https://example.org/privacy/
show_versions = false
```

A small localized “Powered by [WeatherPrism](https://neoground.com/projects/weatherprism) for [WeeWX](https://weewx.com/)” line links directly to the projects. LICENSE.txt and NOTICES.txt remain in the publication and are linked from the HTML head. Search engine indexing depends on the host and crawler. Setting show_versions to true discloses the WeeWX runtime version in public JSON and displays it alongside the compiled skin version. It defaults to false.

## Five-minute reports from a one-minute archive

Merge these settings into the existing weewx.conf report rather than adding a second report. Leave the station archive interval unchanged.

```ini
[StdReport]
    [[WeatherPrism]]
        report_timing = */5 * * * *
        [[[WeatherPrism]]]
            publish_minutes = 5
            refresh_seconds = 300
```

[WeeWX report_timing](https://weewx.com/docs/5.6/reference/weewx-options/stdreport/#report_timing) schedules generation. A forced weectl run bypasses the schedule. Browser polling is independent and can lag by one poll. The default stale_intervals of 2 now corresponds to ten minutes.

Only publish_minutes reduces the resolution of the seven-day timeline and its downloads. The default 0 preserves native records. Value 5 requires aligned one-minute data throughout the recent window. A native five-minute station should leave it at 0. See the [aggregation rules](current.md). Review archived daily extrema, previous deployments and cached copies before treating higher resolution data as private. On a resolution change, regenerate before serving and remove old remote files that are no longer referenced.

## Historical interval warning and recovery

The report name can be WeatherPrismReport or another unique name. Keep skin = WeatherPrism and your existing output path. After upgrading, restart the WeeWX process to load the new Python modules and run the named report. For example, use `weectl report run WeatherPrismReport` as the station service user with the normal station configuration.

Each ordered scan keeps the first valid interval in a conflict. An invalid timestamp type, non-positive or non-integer minute duration, or start before the last accepted end excludes the entire row. Later valid rows still count. The generator does not alter the database, fill gaps or estimate partial rainfall. Scan warnings include the count and up to three examples with Unix end times. The recent and historical scans can encounter the same row. The count describes each scan, not all station history.

If the requested newest interval is rejected, the live report retains its previous snapshot rather than marking an older reading current. Review the logged intervals before any separate archive maintenance. After correcting older records outside the incremental rebuild window, increment archive_revision once to recompute historical summaries.

## Gust direction

If the driver archives windGustDir, add it alongside windGust in the report's existing publish list. The orange compass marker shows the selected gust source. The past-hour peak uses the source recorded with the highest gust. Without that field the speed remains usable and no gust direction is inferred from windDir. Existing publication permissions are unchanged.

## Snow cover in Robin’s Retreat

Include `snowDepth` in `publish` if the station measures ground depth. A zero reading explicitly selects bare ground. When depth is missing the scene can use published `snow`, `snowRate` or the existing precipitation phase estimate. See [scene selection](scene-authoring.md) for limitations. No new sensor is published automatically.

## Weather postcards

In the merged WeatherPrism section set `weather_tips = false` for a purely factual briefing. The default is true, including upgrades with older configuration. This affects Overview and Observations. It does not disable weather intelligence. Historical context uses outTemp and rain only when included in both publish and archive_fields. The annual daylight calendar and dark-sky notes use the existing almanac option and PyEphem.

## Public page and optional Station profile

Use the existing WeatherPrism section. In weewx.conf put the same keys under the report's `[[[WeatherPrism]]]` override. This preserves settings across skin replacements. Add only the fields you need. Restart WeeWX, generate a report and inspect the raw HTML and JSON from the **public** address.

```ini
[WeatherPrism]
    public_name = Orchard Hill
    location = Upper valley
    location_de = Oberes Tal
    title_en = Orchard Hill weather
    description_en = Observations from the meadow above the orchard.
    description_de = Messwerte von der Wiese oberhalb des Obstgartens.
    canonical_url = https://example.org/weather/
    preview_image = https://example.org/weather/orchard.jpg
    preview_alt = Instruments above the orchard
    indexing = true
    profile_enabled = true
    profile_note = Our station has recorded the valley climate since 2008.
    profile_note_de = Wir messen das Klima im Tal seit 2008.
    profile_photo = orchard.jpg
    profile_alt = Mast and rain gauge
    profile_caption = The installation in early spring
    profile_url = about.html
    profile_label = Installation diary
    profile_label_de = Stationstagebuch
```

The stable identity is public_name. Set title for a browser and sharing title override. For public_name, title, description, location, owner, copyright, preview_alt, profile_note, profile_alt, profile_caption, profile_label footer_label_1/2 and footer_url_1/2, append a language code such as `_fr`. The app uses the interface language, then the configured station language when it is explicit, then the unsuffixed value, then English. With language = auto the unsuffixed value is the default. Labels and destinations resolve independently. Blank translations are skipped. Supply a default, station-language or English value for each footer label and URL. Media slots use the interface language, unsuffixed text and English in that order. The generated HTML stays English at the single configured URL. Only configure an absolute public HTTPS canonical URL without query or fragment. Use the actual deployment directory including its trailing slash. Supply an approved still image for sharing. Omit these URLs to omit their tags. Setting indexing to false asks crawlers to exclude the page. Anyone with access can still read the site, including direct JSON and old files.

Profile display defaults off. Text, photo and details link work independently. Host your own photos under the publication directory or supply public HTTPS URLs. WeatherPrism does not copy operator photos. With profile_webcam enabled the existing enabled Webcam is reused while following current readings. The caption marks it as current and Loaded means retrieval time. A configured profile_photo doubles as a fallback during replay, missing camera configuration or retrieval failure. Use a still webcam source. The profile does not create an additional polling loop. A configured external image discloses requests to its provider. Never embed credentials, private camera addresses, precise private locations, secrets or location-bearing photo metadata. Public fields and their translations may be cached.

For a small airfield office, a Davis station feeding WeeWX can use `preset = aviation` for a glance at local wind changes, gusts, pressure and precipitation. Describe sensor exposure in profile_note and link to station details. This is informational only. It cannot replace official observations or briefings and does not provide METAR, ATIS, measured visibility or altimeter settings.

Set `wind_motion = false` under `[WeatherPrism]` to disable the live Overview needle oscillation. The default is true. Motion requires positive speed, at least three recent bearings within 60° of the current bearing and sufficient variation. The excursion is capped at 4° per side. Replay and reduced motion suppress it. The numeric direction and dots remain measured values.
