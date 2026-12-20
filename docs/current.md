# Static data API · schema 3

The modular site now publishes **data/current.json** as a schema 3 manifest. The standalone synthetic review file still embeds the complete schema 2 document with times, durations, series and optional sky data inline. Measurement definitions, station-local aggregation and interval semantics are unchanged. Upgrade the frontend and data generator together. A v2 client cannot consume a v3 manifest.

The additive preferences fields in [station settings](station-settings.md) control presentation and media. Schema 3 is unchanged. Consumers should ignore unknown options. Published media URLs are public. The PWA omits media and logo from its saved station snapshot.

Historical day objects can carry wind, sunSeconds and sunValid as documented in [climate inputs](climate.md). These are additive fields. No additional raw historical readings are published. Upgrading from before 0.20.0 triggers a historical rebuild. The aggregate identity remains at revision 3 for this release.

## Reader contract

1. Revalidate current.json. It contains the public metadata from v2, revision, and ordered chunks. The revision is SHA-256 over the generator's compact sorted manifest before adding revision. Treat it as an opaque change token. A new generation timestamp changes it.
2. Resolve each file as data/recent/ followed by the filename. A block named wp3-<64 lowercase hex characters>.json is addressed by the SHA-256 of its exact uncompressed UTF-8 bytes. Descriptor fields count, first and last refer to archive end times in Unix seconds. Chunks split at UTC midnight, assigning exact midnight to the preceding bucket. These are storage boundaries. Station-local dates remain the only basis for calendar displays.
3. Append times, durations and each series column across blocks in manifest order. Empty archives have no chunks. Validate aligned lengths, time ordering and schema before replacing displayed data. Browser verification uses Web Crypto when available. Hashes detect inconsistent content and do not authenticate a publisher.
4. Keep a single writer per output directory. The generator processes the bounded seven-day window each run, compares bytes and writes only changed blocks. Local replacement commits the manifest last. It removes only obsolete names from the immediately preceding valid manifest. Interrupted writes can leave unreferenced blocks. A damaged prior manifest skips cleanup. Audit the directory after interruptions, privacy changes or remote transfers. Do not retain obsolete public files simply because the UI no longer links them.

Upload blocks before the manifest, avoid content rewriting, revalidate the manifest and preserve the relative tree. Old readers can race cleanup. A failed refresh retains the last rendered view. Reload after an initial failure. FTP and rsync do not guarantee atomic switching or deletion. Restrict access to the full site for private stations. Do not publish dist/fixture, which is an intermediate synthetic document.

## Downloads

The chart's CSV and JSON controls export the primary selected series for the whole plotted period, not the comparison overlay. Both include station, IANA timezone, demo flag, observation ID, export unit and interval end/duration in seconds. JSON adds a label and generation time. Missing values are null in JSON and empty in CSV. CSV metadata is quoted and formula-like prefixes receive a leading apostrophe. Negative numerical measurements remain numeric.

## Optional sky fields

With astronomy enabled, solarDays contains station-local calendar bounds (start, stop), UTC epoch seconds for rise, set, noon, dawn and dusk, and path elevations every 1,800 seconds from midnight plus the closing midnight. Absent crossings are null. Each block has a positions array aligned with times. Entries contain solar altitude, solar azimuth, lunar altitude in degrees, illuminated percentage, a waxing flag and optionally lunar azimuth in degrees. The standalone document groups these as sky.days and sky.positions.

PyEphem uses a zero-elevation observer with atmospheric refraction disabled. The solar center crossing at −0°50′ approximates standard sunrise/set. Civil twilight uses −6°. No terrain correction is included. The selected marker uses an independent calculation at the actual archive timestamp. Lunar shading shows the illuminated fraction in a schematic waxing-right orientation, not a reconstruction of sky rotation. Phase labels near new and full use 0.5% and 99.5% illumination thresholds.

## Historical aggregate transport

Schema 3 adds an optional archive index. Each archive.years entry maps a calendar year to a SHA-256-addressed file under data/archive/. The station overview fetches no year files. Archive requests one year at a time. Climate requests all available years, reusing cached years. The standalone preview carries its synthetic years in embeddedYears. Do not copy standalone demo data into a station deployment.

The yearly JSON array contains station-local ISO dates, actual day length in seconds and a values map. For each sensor, count and valid denote the number and duration of valid observations. Amount channels provide sum. Other supported scalar measurements provide low, high, lowAt, highAt and weighted (sum of value × interval seconds). A crossing flag indicates an interval extending before its assigned day. Missing samples add no weight. A missing date contributes no row. Files contain no older replay series.

- Intervals belong to the day of their end minus one second. A midnight stamp therefore belongs to the preceding day. Scans skip invalid and overlapping rows. A rejected newest interval leaves the previous publication in place. See [interval recovery](station-settings.md#historical-interval-warning-and-recovery). A day qualifies as complete only with full duration and no crossing. Local-day length handles daylight-saving changes. Means use total weighted values divided by valid seconds across all constituent rows. Tied extrema keep the first observation.
- Archive columns and JSON exports include partial periods with counts. Descriptive climate means accept 75% duration coverage and mark partial values. See [climate methods](climate.md). Record summaries and threshold counts use fully covered days. Completed calendar years include all dates. The latest year uses its displayed cutoff. Annual rainfall is the observed sum, with gaps broken and subsequent sections dashed. Climate Explorer compares matching complete dates when enough overlap exists. Date cutoffs follow the last archive day, stepping back one day if that day is incomplete.
- Temperature definitions in Celsius are frost (min < 0), ice (max < 0), summer (max ≥ 25), hot (max ≥ 30). Categories can overlap. Wet days for precipitation use ≥ 1 mm. No long-term reference normal or trend significance is implied.
- Archive JSON and chart downloads use canonical units unless the display-unit export preference is selected. The static API is always canonical. Year and month summaries include coverage and exclude dates beyond the latest available day.

## Presentation preferences

Schema 3 accepts optional language, region, clock, preset, temperature, speed, pressure, rain, height, distance and downloads fields under preferences. Sensor metadata may include a labels map indexed by language code and a customLabel flag. Old reports still load. Regenerate for the new metadata. See [localization](localization.md).

## Refresh and local reader

The producer replaces current.json on a successful run. Generation time is a publication heartbeat. Revision includes it. After successful assembly the browser remembers the v3 manifest content excluding only generatedAt and revision. A later successful poll with identical remaining content updates generation time and checks staleness without rebuilding the charts or rewriting the offline snapshot. A failed refresh forces reassembly on recovery. A changed setting, year reference, solar day or chunk descriptor still invalidates the view. A saved offline generation time can therefore precede the latest successful poll of identical data.

A visible live view with one-minute observations and 60-second polling makes one additional check ten seconds later if the latest observation is 60 to under 120 seconds old. See [update diagnostics](performance.md#diagnosing-delayed-updates).

Minimal local reader for a generated site, run from its publication root with Python 3.13. This shows the last published interval, including nulls. Use an authenticated origin when access must be restricted. A digest cannot identify the operator.

```python
import hashlib, json, re
from pathlib import Path
root = Path("data")
m = json.loads((root / "current.json").read_bytes())
assert m["schemaVersion"] == 3
if m["chunks"]:
    ref = m["chunks"][-1]
    assert re.fullmatch(r"wp3-[a-f0-9]{64}\.json", ref["file"])
    raw = (root / "recent" / ref["file"]).read_bytes()
    assert ref["file"] == "wp3-" + hashlib.sha256(raw).hexdigest() + ".json"
    block = json.loads(raw)
    assert len(block["times"]) == ref["count"] and block["times"][-1] == ref["last"]
    print(ref["last"], {k:(block["series"][k][-1],m["sensors"][k]["unit"]) for k in m["order"]})
else:
    print("Empty archive")
```

Serve the directory with its trailing slash. Revalidate index.html, app.js, style.css, sw.js and current.json. Preserve uncompressed bytes through HTTP compression. Limit any long-lived cache rule to content-addressed paths, taking sensor withdrawal into account. Use same-origin hosting by default. To allow a specific public API reader, an example response header on JSON is `Access-Control-Allow-Origin: https://reader.example`. This does not protect the data from other clients. Disable directory listings and exclude weewx.conf, private backups, the source checkout and fixture data from deployments.

## Extended almanac

With astronomy enabled, each solarDays item may additionally contain moonrise, moonTransit, moonset, nauticalDawn, nauticalDusk, astronomicalDawn and astronomicalDusk. Each is a UTC Unix second in the local civil day [start, stop), or null when no such event falls inside the day. The first matching event is used. Lunar transit is upper culmination. Moonrise and moonset use the upper limb at −34 arcminutes with model refraction disabled. This fixed allowance approximates standard horizon refraction. Nautical and astronomical twilight use the solar center at −12° and −18°. Local topography and actual atmospheric conditions can shift apparent crossings.

The optional skyEvents array contains sorted objects such as `{"kind":"full","time":1792987905}`. Kinds are new, first, full, last, equinox and solstice. For each kind the producer includes occurrences over the replay period and the first one beyond its end. The detailed upcoming list uses times strictly after selection. Highlights also keep events on the selected station date after the exact instant passes. The standalone preview carries the same list at sky.events. Older schema 3 reports omit these additions and retain the basic display. Event dates are astronomical predictions, independent of observed visibility.

The generator uses [PyEphem](https://rhodesmill.org/pyephem/quick.html) directly, matching WeeWX 5.6.0 almanac conventions with the observer settings above. Tests compare against the upstream Almanac API with the same underlying ephemeris. Independent astronomical validation remains open. Missing ephem logs a warning and omits the entire optional sky section while preserving publication of observations.

## Five-minute reports and planetary snapshots

When preferences.publish_minutes is 5, each recent record represents exactly five contiguous, normalized one-minute intervals ending on an epoch multiple of 300 seconds. A gap or partial bucket omits that bucket. If there are input rows but no complete bucket, or the input resolution is incompatible, generation fails and the previous site remains in place. Times and astronomical positions use the published ends.

- Amounts, sunshineDur, rainDur, windrun and lightning_strike_count sum. Wind gust uses the maximum with its first matching direction. Wind direction uses the speed-weighted resultant, ignoring calm samples. A missing companion, calm or indeterminate direction yields null. Other directional channels use equal weights.
- Technical and state values use the last reading. Other values, including rates, use the arithmetic mean. A missing requisite observation gives null. Check the treatment of custom sensors before enabling this option.
- Daily aggregates retain original valid durations, values and extrema times. A five-minute temperature chart can therefore have a lower peak than the daily high. Existing archived files and previously saved snapshots can still contain higher resolution information.

Sky positions append lunar azimuth in degrees as an optional sixth element. With almanac and extended_almanac enabled, ephemeris contains a single snapshot at the latest published epoch time. Its sidereal angle is in degrees, moonIndex is the WeeWX phase index and dates pairs previous and next lunar quarters, equinoxes and solstices. Each of ten named bodies provides rising, transit, setting and antitransit pairs in Unix seconds with null for missing events. The observer uses sea level, zero pressure and a −34 arcminute horizon for limb crossings. The solar curve retains its fixed center convention above.

Body angles use degrees. The a_ra/a_dec, g_ra/g_dec and ra/dec pairs are astrometric, apparent geocentric and apparent topocentric coordinates respectively. Additional fields include az, alt, elong, radius, hlong, hlat, mag, earth_distance in AU and phase in percent. The UI presents a subset with angular radius converted to arcseconds. The static export bounds the open-ended WeeWX body interface to Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune and Pluto. Arbitrary stars, satellites and per-minute planetary histories are outside this contract.

Extended PyEphem body entries can include arc, an array of [seconds relative to report time, apparent altitude in degrees] pairs spanning ±24 hours in half-hour steps with event instants included. This latest-report graph supplements the event table. Older files may omit the array. Optional technical series follow the same public times and missing-value contract as other channels.

## Browser recovery

Live pages coalesce focus, visibility restoration, back-forward cache restoration and preferences closure for 200 ms. Reconnection and manual refresh request data directly. One manifest assembly runs at a time with a 15-second deadline. A failed online load, including fallback to saved observations, schedules one fresh attempt after 1.5 seconds. Normal polling continues. No live update may replace a pinned selection. Moving the slider to its right endpoint resumes Latest and releasing it requests a refresh. Explicit replay links, chart selections and playback stay pinned even at the last sample.

Archive and Climate share in-flight requests by file hash. Each year download has a 20-second deadline. On failure while online the browser retries once after 800 ms bypassing its HTTP cache. Both attempts check the year and verify SHA-256 where Web Crypto is available. Persistent failures expose Retry. If the file consistently returns 404, check the exact year filename in current.json against the published directory and any cache or mirror. Reload the current manifest after correcting the publication.

## Astronomical observations

With almanac enabled, skyEvents starts at the first station midnight in replay. Solar events can include season, e.g. `{"kind":"solstice","time":1797886200,"season":"winter"}`. The generator derives the astronomical season from latitude sign and event month, reversing the hemisphere south of the equator. At latitude zero it omits the label. This is independent of the climate profile and does not describe local weather. Countdowns compare station calendar dates, avoiding DST errors. Up to two highlighted events cover the next seven dates and today. A quarter phase is included today or as a fallback.

Each solarDays record can carry an observing array. Examples are `{"planet":"Jupiter","time":1797912000,"alt":51,"az":180}` and `{"shower":"URS","time":1797919200,"glare":true}`. Times are epoch seconds. The generator samples at 30-minute intervals for the local morning before noon and for the night from noon through the following morning. Each interval contributes at most one planet and one shower. A viewing opportunity can therefore belong to the next calendar date. Show only the first unexpired opportunity of each type, including its local date. No coordinates or external service are required in the browser.

- PyEphem uses the station observer without refraction. Among Venus, Jupiter, Saturn and Mars, require solar altitude ≤ −12°, planet altitude ≥ 20° and magnitude ≤ 1.5. Choose the highest qualifying sample per planet in each window and rotate among eligible planets by local calendar day. A lone eligible planet can recur. Azimuth runs clockwise from true north.
- The [American Meteor Society annual table](https://www.amsmeteors.org/meteor-showers/2020-meteor-shower-list/) supplies approximate recurring ranges, typical maxima and radiants in sky.py. See the [annual calendar](https://www.amsmeteors.org/calendar/) for year-specific differences. The implementation uses nine streams and limits highlights to active dates within one day of a nominal maximum. The optional peak timestamp identifies that typical local date only. Display it separately from the viewing time. Require solar altitude ≤ −18° and radiant altitude ≥ 25°. Rank by radiant elevation, subtracting 25 points if the Moon is above the horizon and at least 60% illuminated. Flag that interference on the selected sample. Fixed J2000 radiants approximate the peak and omit daily radiant drift.
- These times are suggestions for clear skies. They are neither observed sightings nor exact peak forecasts. Terrain, light pollution, weather and yearly variations may prevent viewing. Older reports without observing retain their calendar display.

Run `python -m unittest discover -s tests -p test_sky.py` and `node tests/sky-notes.cjs` with the project environment active after building.

## Daylight, observing and historical context

The optional skyCalendar array (standalone sky.calendar) holds the station years touched by replay. Each object has year, lengths and events. Daylight lengths are seconds from PyEphem geometric solar-center crossings at −50 arcminutes, indexed from seven days before January 1 for the prior-week comparison. Leap years have 373 entries, ordinary years 372. Polar always-up and never-up days use 86400 and 0. An unmatched crossing may be null. Changes compare local dates, independent of the selected weather interval. Each event supplies kind and UTC time for principal lunar phases and seasonal transitions. Calendar inputs are cached in-process. The annual chart can be explored independently. Selecting the station day resets its cursor.

The optional observing samples now also include a pair of bodies and separation in degrees when two eligible bright objects approach within 5° in the 30-minute grid. The Moon must be at least 15° high. This is a sampled apparent pairing, not the instant of conjunction. A separate sample with moonUp and illumination selects a moonless or less moonlit instant during astronomical darkness. The phase percentage is rounded when the Moon is up. This is not a measurement of sky brightness. The checks include an approximate comparison of five 2026 daylight durations at 50.3° N against [NOAA solar equations](https://www.gml.noaa.gov/grad/solcalc/solareqns.PDF) with an eight-minute tolerance. This does not independently validate planetary predictions.

Optional briefHistory entries apply to archive end timestamps in (start, stop]. They contain only compact comparisons derived from public daily files. Keys include low, high, cold, warm and samples for prior same-month temperatures, rainMax in mm for the preceding 90 days and wetDays, dryDays, iceDays and hotDays when available. See [conditions](conditions.md) for thresholds. Prior year files are cached as compact tuples by content hash on the report host. Opening Overview does not fetch archive years.

## Daily summary additions

Optional four-element arrays store interval seconds after unit conversion and validity filtering. For outTemp, thermalSeconds partitions °C into below 0, 0 through 7.2 inclusive, above 7.2 to below 30, and at least 30. For rainRate, rateSeconds partitions mm/h into zero, positive below 2.5, 2.5 to below 10, and at least 10. Missing arrays indicate unavailable duration data. Example thermalSeconds [3600,7200,75600,0] represents one frost hour and two chill hours on a 24-hour day.

Aggregate identity revision 3 forces one full historical read on upgrade. Allow extra time for the first report. Existing WeeWX rows remain untouched.

## Public HTML and optional copy

The schema stays at 3. See [station settings](station-settings.md#public-page-and-optional-station-profile) for the additive public preferences. Explicit localized display names do not change the station identifier. Disabled profile fields are omitted. Links, timestamps, sensor IDs, units and zone identifiers have a single language-independent value.

The installed index.html is a template. The report generator prepares an English summary from the final filtered recent view, publishes chunks and current.json, then atomically replaces the public index. It excludes index matches from subsequent WeeWX CopyGenerator lists, including older copy_once and copy_always entries. Retain the supplied generator order. LICENSE.txt, API.txt and NOTICES.txt are available relative to the public root. The API link and JSON alternate link allow discovery without running scripts.

Observed identifies the last published interval end. Report generated identifies generatedAt. At generation, an observation older than stale_intervals times its duration is explicitly marked stale. Both absolute timestamps remain visible so readers can judge age after reporting stops. A static document cannot advance a status clock. The snapshot shows only available temperature, humidity, wind speed and sea-level pressure in canonical units. It is replaced after app startup succeeds. Offline navigation may show a cached shell or saved observations. Revalidate HTML and do not cache it as immutable.

## Solar context and inspection

The replay strip uses one position per observation. Gold marks daylight, peach civil twilight and blue night. The main chart shades twilight and night against elapsed station time. Both use the solar elevation at the observation timestamp, with daylight from 0° and twilight from −6° up to 0°. These are sampled bands. For event times use the almanac. Missing positions have no band. Gaps in time remain visible on the chart, while the slider follows available readings.

Hover over the timeline to preview the chart metric without seeking. Inspect the chart for individual readings at a timestamp, including the dashed companion series when enabled. The dot shows the recorded value and can fall away from the weighted center of a dense trace. Tap or click to select. In archive summaries the marker between the recorded extremes locates the interval-weighted mean. Sums, flat ranges and unavailable means omit this scale.

## Following new reports

When the latest timestamp advances, changed instrument readings settle into place using the final formatted values. The plot, changed instrument sparklines and changed wind sectors briefly brighten. Direction and gust markers take the shortest arc between valid bearings. No interpolation is written to the data or readouts. Replays, unchanged timestamps, hidden documents and reduced motion skip this treatment. The [scene renderer](scene-authoring.md) handles illustration changes separately.

## Installation diagnostics

Packaged generators include `generatorVersion` (for example `"1.1.0"`) and, when available, `archiveIntervalSeconds` for the latest accepted archive record before publication grouping. Both fields are optional for older publishers. Use individual durations for analysis. The application version comes from the installed frontend and may differ while an older service worker remains active.
