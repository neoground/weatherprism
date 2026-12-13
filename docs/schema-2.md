# Observation API · schema 2

One relative GET of **data/current.json** returns the station and its recent interval series. UTF-8, numeric observations, no external dependencies. This replaces the draft [single snapshot](schema-1.md). Deploy matching assets and JSON together. Future breaking changes require a schema bump. Do not cache unversioned resources indefinitely.

| Field | Contract |
|---|---|
| schemaVersion, demo | Integer 2 and explicit boolean. The browser never substitutes a demo for a failed station. |
| station, timeZone | Public name and IANA zone. Station generation requires zoneinfo. |
| generatedAt | Unix seconds UTC, distinct from latest archived end. |
| order, sensors | Ordered channel IDs and metadata keyed by ID. Label, canonical unit, kind, digits and section. |
| preferences | Public defaults only. |
| times, durations | Strictly ordered interval ends in UTC seconds and aligned duration in seconds. Each interval is open at start and closed at end. |
| series | Numeric or null array per published key with exactly one position per timestamp. |

For a station with data, the latest temperature is series.outTemp.at(-1) when that key exists. Absent keys did not occur or were not published. Present columns may be completely null. Non-finite readings become null. Missing intervals do not receive fabricated timestamps. Generation queries the last seven elapsed days by end time and rejects overlap. The demo has 1,005 ten-minute rows over seven days with three consecutive missing rows. It is generated from deterministic functions, not a meteorological model or a measured archive.

## Interpretation

- Day attribution uses the station calendar one second before the end timestamp. A midnight record belongs to the preceding day. Whole intervals are assigned by end convention, never split across dates. Archive tables show available hours and sample counts. Eight local dates can intersect a seven-day window.
- Extrema are observed archive values with first occurrence on ties. The hero uses the selected day through selection. The chart and rose describe the full plotted window, potentially including later observations. Means weight valid readings by interval duration. No climate completeness is implied.
- Pressure and temperature changes require an exact sample three hours earlier. Temperature differences use the display factor without the absolute offset. Missing values do not become zero. Rain bars show interval amounts, the overview sums observed intervals through selection and reports valid hours, and rate is separate. The fixture derives its rate from each ten-minute amount.
- The compass points toward the source. Its dots show the preceding hour. The rose groups duration into 16 nearest sectors, with north crossing 360°, and speeds below 3, 3 to below 7 and at least 7 m/s. Exactly zero is calm. Missing speed or unusable non-calm direction counts as unknown. The denominator is recorded seconds, excluding absent intervals. Sector radial length scales to the most frequent direction. These are exploratory bins, not a warning scale.
- Charts position points by elapsed time. The scrubber moves by observed record. Chart inspection snaps to the nearest plotted record with its actual time. Lines break at missing values and missing intervals. Direction and state use dots. Marker colors use physical values in weather.js. Archive bars show low to high and the duration-weighted mean.
- Production latest mode polls every minute while visible. A delay exceeding twice the last interval triggers the provisional stale label. Historical selection pauses polling. This is a bounded first version. No incremental manifest, long-term calendar history, authenticated delivery or transactional remote deployment yet.
