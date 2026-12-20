# Reading WeatherPrism's weather signals

The compact briefing and the detailed instruments share one deterministic computation in frontend/analysis.ts. The station supplies the canonical readings. The client calculates interpretations on demand for the chosen record. The original measurements remain available in the plot, table and JSON. There is no network inference, forecast or warning service.

## Inspecting an observation

From Overview or Observations, choose a briefing item to open the corresponding chart. The first item opens the explanation below the instruments. Traces in Weather in context end at the selected observation. Hover to inspect an interval or select it to jump. Keyboard users can choose an instrument title and use the main time slider or previous/next buttons. The main chart can include later observations for retrospective comparison. Its plotted-period statistics and wind rose describe the entire plot. The briefing, event log and condition object use only the selected interval and earlier evidence.

**Worked example.** The synthetic Sunday archive ends at 14:00 Berlin time. The newest precipitation event contains 6.8 mm. Its last positive interval ended at 13:10. Fifty minutes of observed zeros leave the event open under the default hour rule. Playback at the earliest event hides both later events. A new measurement can change the interpretation without rewriting earlier decisions.

## Observation methods

- Changes use the nearest archive timestamp to one, three or 24 elapsed hours earlier. The tolerance is half the current interval, capped at ten minutes. A tie favors the earlier record. Missing endpoints yield no change. Actual durations appear for approximate matches. Pressure, temperature and relative humidity use hPa, temperature differences and percentage points respectively. Absolute °F offsets never enter differences.
- The [NWS pressure tendency definition](https://forecast.weather.gov/glossary.php?word=pressure+tendency) informs the three-hour view. Station pressure and sea-level pressure remain distinct. Net changes smaller than 0.1 hPa are described as little change. An interior low or high must extend 0.5 hPa beyond both endpoints to mark a reversal. Both extremes indicate fluctuations. Gaps restrict interpretation to endpoints. These are local display rules, not coded synoptic reports.
- Positive interval amounts mark wet intervals. One event spans the beginning of its first wet interval through the end of its last wet interval. Short intervening zero runs count toward elapsed duration. The configurable dry break closes the event. Missing amounts or time gaps interrupt it. A start without an observed dry break is marked partial. Peak reported rates are selected from wet intervals only. Neither rate nor intensity is integrated into the event sum. Negative amounts are invalid. The 1/6/24-hour totals omit intervals crossing the left boundary rather than inventing a fraction. The percentage shown for partial windows is valid duration divided by requested duration.
- Dry duration in replay counts uninterrupted measured zeros. With no preceding wet reading in that continuous segment the duration is a lower bound. Climate uses a separate calendar definition. A complete station day with at least 1 mm is wet, a complete day below 1 mm is dry and can contain trace rain. Incomplete dates, missing dates and invalid totals terminate runs. The first longest run wins ties. Calendar records are retrospective for all published years.
- The trailing-hour scalar mean weights wind speed by interval overlap. The vector direction uses the speed-duration weighted sine and cosine of source bearings. Calm intervals contribute coverage but no bearing. Positive speed without direction is excluded from vector coverage. Persistence is resultant length divided by summed speed-duration, from zero to one. Direction requires at least 80% time coverage and persistence of 0.10. A gust maximum is distinct from the peak interval speed.
- The solar instrument integrates archive mean irradiance over valid interval overlap in the preceding 24 hours, dividing watt-seconds per square metre by 3,600,000. Interpretation as energy requires interval means. Duration is shown because missing coverage cannot be replaced with zero. UV categories use boundaries 3, 6, 8 and 11 following the [EPA scale](https://www.epa.gov/sunsafety/uv-index-scale-0), applied to the numeric index.

## Scene inputs and inference limits

[WeatherScene](scene-authoring.md) receives the scene anchor timestamp, rendering options and conditions calculated through the selected reading. Briefings and measurements follow the actual selection. A missing dimension is null. Robin’s Retreat illustrates selected conditions with weather effects across all five appearances.

- The sky estimate requires computed solar altitude of at least 10°, measured irradiance and modeled maxSolarRad of at least 120 W/m² for the reference. At least two contiguous eligible intervals are required within the trailing 30 minutes. Ratio of duration-weighted measured to modeled energy at or above 0.80 suggests mostly clear conditions, at or below 0.35 suggests cloudy, and intermediate results suggest partial cloud. Shading, aerosols and calibration can bias this proxy. Nighttime darkness never implies clear skies.
- A positive rain amount or rate supplies precipitation evidence. Wet-bulb temperature is preferred over outdoor temperature. At or below 0°C snow is possible, above 0 through 2°C mixed precipitation is possible, and above 2°C rain is likely. Gauges can lag precipitation and these thresholds cannot determine phase reliably. Rate bands use 2.5 and 10 mm/h as illustrative boundaries. A positive amount in the preceding hour suggests possible wet ground. Snow depth and lightning counts require separately published observations.
- [NWS fog ingredients](https://www.weather.gov/source/zhu/ZHU_Training_Page/fog_stuff/forecasting_fog/RADIATION_ADVECTION_FOG.html) inform a conservative possibility flag. Relative humidity of at least 95%, a temperature minus dew point spread of 0–1°C and wind at most 2 m/s must coincide. This does not measure visibility. The climate profile is independent of the UI theme. Temperate calendar seasons use the selected station-local month and configured hemisphere. Other profiles leave season unknown.
- Up to three ranked facts are displayed. Three-hour thresholds are 1 hPa, 2°C and 10 percentage points. Other candidates include detected strikes, possible frozen precipitation, recent events, uninterrupted dry periods of at least 24 hours, fog potential, freezing air, gusts of at least 10 m/s and UV of at least 6. These rankings and thresholds are editorial heuristics. Scores are not probabilities.

Overview rain sums valid interval amounts in the selected station day. The caption gives the local cutoff time, with 24:00 denoting the end of the preceding day. Missing intervals can reduce the observed sum. Time since measured rain refers to the last positive interval and is limited by gaps. Dense traces group samples horizontally and retain the low and high range. Rain bars show the peak interval in each group. Inspect a bar for the original reading. Neither the displayed peaks nor rain rates represent accumulated rainfall.

## Reading colors

Primary numbers and traces share canonical physical scales in frontend/weather.js. For example, 5 °C is blue and 25 °C is orange even when displayed in Fahrenheit. The hue follows the reading, independent of the selected time range. Theme lightness changes with the surface. SVG gradients sample the visible range at nine heights. Secondary comparison lines remain neutral. These colors encode magnitude and do not indicate warnings or local climatological anomalies.

## Plots and tables

Nonnegative wind speed, solar irradiance, UV and rate plots use a zero baseline with separate fills for uninterrupted runs. Temperature plots mark freezing when visible. Direction dots use compass labels. The humidity strip shows the current percentage. Six-hour sparkline summaries show observed totals for amounts and maxima for speed, irradiance, UV and rates. A peak summary can cover fewer than six hours when readings are missing.

Choose a plotted low or high to replay its observation. The observation table opens on the selected row and renders up to 48 samples per page. The page slider appears from six pages onward. Table navigation leaves the replay cursor unchanged. CSV and JSON retain all plotted samples.

The hero compass shows the current source, recent directions and an optional orange gust marker. The one-hour directional persistence meter requires at least 48 minutes of vector coverage and positive wind weight. It measures alignment of weighted directions. High persistence can coexist with substantial changes in wind speed.

### Scene readings and replay

The expanded view sums observed rain amounts in complete intervals wholly inside the preceding six hours. Coverage below six hours is labelled partial. An empty set gives an unavailable reading. Rain animation responds to precipitation evidence at the cursor. A six-hour accumulation alone never implies current rain. The dry summary rounds down to whole hours and switches to whole days after 48 hours.

Day labels seek the available interval end nearest station-local noon. Previous, Next and slider arrow keys move one available record. Shift-click targets five minutes away, advancing by at least one record. Playback targets 15 minutes per tick. Both controls follow actual timestamps without interpolation.

### Cold-weather and astronomy notes

From 0 to 2 °C the brief can flag possible ground frost. Below zero it reports the measured air condition. At or below zero with current precipitation or a wet interval in the past hour it can flag possible ice on wet surfaces. These are descriptive cues, with no measurement of road temperature or confirmation of ice. Zero wind means no wind detected. The brief describes positive speeds below 0.5 m/s as a very light breeze.

Solar journey and Almanac highlight new and full moons, solstices and equinoxes in the next seven days relative to the selected reading if supplied by the station. The moon links to Almanac only when enabled.

The astronomy panel fills up to two places with supplied events, using upcoming events including quarter phases when fewer than two highlights qualify. Daylight duration and the daylight bar require an ordered sunrise and sunset pair. The marker uses the actual local day length. Dawn and dusk refer to civil twilight. The overview uses orange gust emphasis from 10 m/s, matching the briefing threshold independently of display units.

## Station comparisons and weather postcards

The briefing still ranks at most three factual observations. A temperature difference of at least 3 °C uses an exact elapsed 24-hour comparison, so the two local clock times may differ across DST. A three-hour pressure change of at least 4 hPa receives stronger wording. A nonnegative air to dew-point spread of at most 1 °C can suggest near saturation when the fog cue is absent. None of these is a forecast.

Historical comparisons use complete, non-crossing station days from published archive channels. The same month in earlier years needs 60 daily observations spanning at least three years. Compare current temperature with sorted lows and highs at indices floor(N/10) from the respective tails. Higher priority goes to crossing or coming within 1 °C of a previous extreme. These are sample comparisons, not climate normals or certified records. The wettest-day cue requires all 90 preceding days, uninterrupted amounts from midnight and a running total of at least 1 mm strictly exceeding the largest comparison day. Consecutive runs count backwards through yesterday for up to 90 days. Missing coverage ends a run. Show runs from three wet days (≥1 mm), hot days (high ≥30 °C) or ice days (high <0 °C), or seven rainless days (0 mm).

Weather postcards are optional commentary. The local selection rotates within an eligible theme in three-hour UTC slots aligned with scenery rotation and repeats on replay. A different condition can change the message within a slot. No tip is needed when evidence is sparse or the briefing flags icing or lightning. The extra line never replaces a ranked observation.

The selected observation determines the topic before wording rotates. A reported zero rain rate ends rain commentary even if an earlier shower contributed to the interval. Without a rate the latest interval detection is the fallback, so the exact end of a shower can be uncertain. The six-hour scene total never triggers a rain postcard.

## Combined observations and noteworthy days

A drop of at least 3 °C over exactly three hours can combine with a wind speed rise of at least 3 m/s or an outdoor relative humidity rise of at least 15 percentage points. Wind takes precedence when both qualify. These compare published endpoints, with no claim about continuous change between them or the cause. The combined item replaces its component trend items. The three-item limit still applies.

After seven or more complete rainless station days through yesterday, a positive published interval total within the current station day changes the streak item to rain after a dry spell. The postcard mentions the rain only while the usual current-rain gate is open. A reported daily high above the prior same-month maximum can remain in the briefing after temperatures return to ordinary values. Selecting it returns to the observed peak. These comparisons use the existing briefHistory inputs, never future rows or a separate historical request.

In the archive, choose outside temperature or rain for the largest daily high-to-low difference or wettest day within the selected month or year. The summary requires at least two complete non-crossing days for the field and a positive result. Ties show the first date. Choose the date in a yearly summary to open its month. A temperature range is displayed as a difference, including in Fahrenheit.

On quiet days the briefing can show a three-hour change or a current reading. If fewer than two items are available, the interval count covers the published timeline up to the cursor. It does not imply continuous coverage.
