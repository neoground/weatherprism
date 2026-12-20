# Climate explorer · methods and data contract

The selected observation drives the comparison bars and annual curve. Choose a year and month, inspect the same window in earlier years, then open its daily Archive. The other instruments use their own named inputs. A pressure selection does not turn the rain panel into a pressure summary.

## Coverage and comparison

- Archive timestamps are interval ends. Midnight belongs to the preceding station date. Each daily channel must cover the local day length without crossing its opening boundary. The generator rejects overlap and ignores negative wind speed, precipitation amounts and rates. A civil day can last 23 or 25 hours. No missing day is filled with zero.
- For the newest year, a final day with no complete sensor is excluded when a preceding calendar day exists in that year. The displayed end date is authoritative. In matching-period mode earlier year windows run to the same calendar month and day, clipping 29 February to the end of a shorter February. A selected earlier full month uses all its dates. Year and month summaries show counts of eligible days. A gap affects only its channel and date. A missing first season can leave too few matches to compare.
- Amounts sum intervals. Other selected variables use duration-weighted means. Archive high and low are extrema of recorded intervals. The bars describe each period separately. The comparison underneath uses a common calendar sample.
- For each complete selected day, gather complete observations for the same month and day in earlier years only. February 29 matches only February 29. At least one earlier observation is required per date. Each contributing year has equal weight on that date. A year with an outage can still supply all its other dates.
- For continuous variables, average the historical daily means by date, then weight both sides by the selected dates’ civil durations. Require matches for at least 75% of elapsed calendar dates. For amounts, sum each side’s daily amounts across matching dates only, using the earlier mean amount per date. Require at least 90% matched days because a short outage can hide an entire storm. These are display safeguards, not statistical guarantees. Missing storms or seasons can bias even a large sample. No scaling fills unmatched dates.
- The counts show matching dates out of the selected window and the number of distinct contributing years. A matched sum describes only those dates. The observed sum, complete-period bars, degree days, counts and extremes keep their separate definitions. The difference is selected minus prior. Show no difference if either is missing. For temperatures convert the difference without the Fahrenheit or Kelvin offset.
- The annual curve uses calendar months with partial descriptive means as described below. Gaps interrupt the line. Each month independently uses the 1991–2020 station mean only after 2020 and only with all 30 complete months. Otherwise show the earlier complete-month mean and sample count. This is a conservative station reference, without homogenization or adjustment for instrument changes. It does not assert an official climatological normal. Do not equate the period comparison baseline with the curve baseline.
- Temperature indices use a daily mean M computed from interval durations in °C. Heating sums max(B−M,0), cooling sums max(M−B,0), growing sums max(M−G,0). Defaults are B=18 and G=10. Bases can change during exploration. No upper crop cap. Each complete civil day contributes once. °F·d uses a factor of 1.8. This differs from the [NWS daily high/low midpoint convention](https://www.weather.gov/key/climate_heat_cool). Degree days are descriptive proxies, not measured energy or a crop forecast.
- Frost uses daily minimum below 0 °C. Ice uses maximum below 0 °C. Summer and hot days use maxima at least 25 and 30 °C. The warm minimum count requires a whole calendar day at or above 20 °C. It does not measure a sunset-to-sunrise tropical night.
- Wet days use at least 1 mm and heavy days at least 10 mm. The wettest day uses measured interval amounts. Peak rate and gust use separate recorded maxima and their end timestamps. Ties retain the first occurrence. A zero wettest amount means no measured rain on eligible dates.

## Optional inputs

Keep the existing publication boundary. Add the desired keys to **both** publish and archive_fields. The following is an archive example only. Check both lists before applying changes.

```ini
archive_fields = outTemp, rain, rainRate, windSpeed, windDir, windGust, barometer, outHumidity, sunshineDur
```

Historical files still require at least one regular aggregate channel. windDir and sunshineDur are auxiliary inputs. They do not appear in the scalar historical sensor selector. Reported sunshine must be seconds of sunshine within each archive interval after conversion. Never supply a cumulative day counter. For each eligible row 0 ≤ duration ≤ interval, add its duration to sunSeconds and interval length to sunValid. Use only dates with sunValid equal to day length. No estimate from radiation or UV. The demo uses synthetic durations.

When windSpeed and windDir are both requested and published, wind is an array of 17 durations in seconds. Indices 0–15 are source bearings clockwise from north, nearest 22.5° sector with exact ties clockwise. Index 16 is zero speed regardless of direction. Positive speed without a valid direction is missing. Accept 360° as north. Require sector plus calm time to equal the day length. Percentages include calm time in the denominator. The longest spoke scales to the available radius. Use the percentages for cross-period comparisons.

The archive identity changes once on upgrade. Plan for a full rebuild and review storage and publication transfer. No provider, external climate service or client-side raw multiyear feed is required.

## Sharing a selection

Archive and Climate use hash routes under the current site directory. For example, append `#archive?period=2026-03&sensor=rain` for March 2026 precipitation or `#climate?period=2024-04&sensor=outTemp` for the preview outage. Use four digits for a year and two for a month. Omitting the sensor uses the station default archive selection. The browser history follows year, month and observation changes. Invalid years, months or unknown observation IDs offer a return to the latest year. Valid periods with missing data retain their gaps.

Reset explorer restores the latest year, year-to-date window, default channel and degree-day bases. It cannot supply missing comparison data. Base overrides, theme and units are local to the visitor and excluded from shared links. The lightweight recent archive without historical year files does not use this route contract.

## Descriptive coverage

Year bars default to calendar years. Completed years span 365 or 366 days. The current year ends at the indicated cutoff. Matching that cutoff across years can give different day counts around leap years. Recorded extrema describe available readings, so gaps can hide a more extreme event.

The monthly temperature grid, annual curve and year bars accept duration-weighted descriptive means with at least 75% valid time in the displayed window. An asterisk flags partial results. The denominator for coverage includes 24 hours per absent date and actual civil lengths for known dates. Boundary-crossing summaries are excluded. The mean divides by valid time only. This display threshold is a project choice and cannot correct seasonal or time-of-day sampling bias. Monthly and yearly amount bars require complete coverage. Matched comparisons use the subset described above. Faint marks on the rain calendar distinguish gaps from measured zero.

## Archive recovery and descriptive grids

A paused replay can retain a year filename that publication has retired. After the ordinary file retry fails, fetch current.json without cache. Accept a changed year index only for the same station, zone and archive sensor configuration. Keep the recent timeline and selection. Load the new content-addressed year with the usual integrity checks. An unchanged index or incompatible publication still reports failure. Reproduce with `node tests/replay-archive.cjs`.

The climate year bars and monthly grid start with the latest year. Select observed minimum or maximum alongside the existing mean. Amounts use the lowest or highest complete daily sum since the archive lacks interval extrema for amounts. Asterisks flag partial months. These are descriptive values and do not change comparison thresholds.

Accumulated rainfall adds observed amounts without extrapolation. Break the line for absent days. Dot only the affected segment when daily coverage falls below 95% or an interval crosses the boundary. Show duration coverage beside partial totals, counting absent days as 24 hours where no local-day metadata exists. This percentage can therefore be approximate across DST gaps.

## Record book and seasonal profiles

The selected observation and optional month filter the record book across archived years. Rank daily highs, lows, weighted means or ranges. For amount channels rank daily totals or overlapping 7 and 30 calendar day sums by end date. A missing or incomplete day breaks a rolling window. Equal values remain separate in the ranking. Record progression keeps only strict improvements, most recent first. Select a result to inspect its ending month. On this date compares the same month and day across years independently of the ranking.

Monthly wind roses share an area scale across the visible months. The dominant sector percentage includes calm time in the denominator. Sunshine shows hours per complete day. Include earlier years pools eligible days through the selected year. Select a month to focus the report.

Growing conditions and rain intensity use the selected period and complete days per channel. Frost-free runs require consecutive days with archived minima at least 0 °C. Chill hours are a simple 0–7.2 °C exposure count without crop-specific weighting. Rate shares use positive-rate time only. Durations classify whole archive intervals from their reported values, so brief showers or temperature excursions can be missed or overstated. See [daily summary fields](current.md).

Include the relevant names in both publish and archive_fields. Wind needs windSpeed and windDir together, sunshine needs sunshineDur, intensity needs rainRate and thermal bands need outTemp. Unsupported panels stay hidden.

### Interval rain summary

The Climate header sums observed intervals across the published history, excluding daily records with crossing intervals. Gaps can reduce this sum. The wettest day and count of days with at least 1 mm use complete station days only. A dry record has no wettest date. The threshold is evaluated in millimeters before conversion. Other amount channels use the same arithmetic with neutral labels.
