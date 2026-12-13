# Current observation · draft schema 1

GET ./data/current.json relative to the application. UTF-8 JSON. See dist/preview/data/current.json after the build. A single atomic replacement is the publication unit. No manifest or cross-file consistency promise yet. The preview and station use the same serializer.

| Key | Meaning |
| --- | --- |
| schemaVersion | Integer 1. Reject unknown versions. Add optional keys within a version, bump for changed units, semantics or required shape. |
| demo | Boolean set by the build. Never fall back to a sample on a station failure. |
| station, timeZone | Operator-approved public name and IANA zone. Set the latter explicitly. UTC is the configuration default. Real generation requires zoneinfo data. |
| generatedAt, observedAt | UTC Unix seconds. Generation and end of the observation interval respectively. No record means null observedAt and intervalSeconds and empty maps. |
| intervalSeconds | Positive archive duration in seconds converted from minutes. Treat the interval as (end − duration, end]. No assumption of identical cadence across rows. |
| values, units | Parallel objects keyed by observation ID. Absent means unpublished or absent from the row. Null means missing or nonfinite. Zero is a reading. Row presence alone does not establish a working sensor. |

| Field | Canonical unit | Meaning |
| --- | --- | --- |
| outTemp | °C | Outdoor temperature |
| outHumidity | % | Outdoor relative humidity |
| barometer | hPa | Sea-level reduced pressure |
| windSpeed | m/s | Interval wind speed |
| windDir | ° | Meteorological bearing from which wind arrives |
| rain | mm | Depth in this interval only |

Only permitted fields from skin.conf intersected with FIELDS can pass. The fixture is already canonical. Production delegates conversion to WeeWX. There is no physical range checking or derived condition classification yet. The browser rounds only for presentation. It flags age over twice the interval as stale, a provisional heuristic, and needs reload for new samples. No history, forecast, daily total or instantaneous rain intensity is implied.

## Operator boundary

All output is public to anyone with read access. Protect the entire directory for private use. CORS cannot enforce privacy. Prefer revalidation on JSON and unversioned assets. Use application/json, text/javascript and text/css, and preserve the relative tree. Replacing local files does not revoke cached remote copies. Do not copy the repository or preview directory into station publication. Serve the station output alone.

