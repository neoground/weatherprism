# WeatherPrism scenery · Robin’s Retreat

Robin’s Retreat includes 45 paintings across Cottage, Meadow and Lakeside. Each has spring, summer, autumn, bare winter and snowy winter in daylight, twilight and night.

For automatic seasons set `hemisphere = north` or `south` and `climate_profile = temperate` in the WeatherPrism section of skin.conf. In the north, spring starts on March 1, summer on June 1, autumn on September 1 and winter on December 1. Southern stations shift by six months. Replay uses the reading’s station-local date. Unknown hemisphere or a non-temperate profile retains the bare winter fallback. Snow cover takes priority in every season. Location rotation and solar lighting are independent of these boundaries.

### Light wind on water

The lake uses a square-root response to wind pressure for low-speed legibility, with small glints on short wave crests. Calm water remains still. Rain rings remain independent. Check the snowless winter day at 3.2 km/h sustained and 8 km/h gusts (0.89 and 2.22 m/s in the canonical model). Compare the same open patch at both sizes and verify stationary pier posts at higher speeds.

### Decorative wildlife

Set `scene_wildlife = false` under `[WeatherPrism]` to omit the optional pass. It defaults to true in animated scenery. Robin, weather effects and the three-hour location rotation work independently. None, static and reduced motion skip this pass. These are illustrated visitors, never sightings, forecasts or an input to station analysis.

Use **Flower visitors**, **Feeder visit** or **Fireflies** in the [lab](#interactive-scenery-lab). Each sets the location, season, lighting, weather and seed, and restarts the visit. Select Animate if motion is reduced. Toggle Wildlife under Effect layers to compare. Pink circles in Show mappings mark the local anchors.

The [painter](../frontend/scenery/wildlife.js) uses the scene clock and seed. No extra images, timers or network requests are required. The following thresholds are artistic choices in canonical units. Rain, snow, fog, lightning or missing wind speed suppress all visits.

- Daylight butterflies use `flowers` at 13 °C or warmer, under 5 m/s wind, under 8 m/s gust and under 84% cloud. One flies for up to 15 seconds per 37 seconds, or per 86 seconds in autumn. Summer adds a second staggered visit and drifting pollen near the flowers.
- Summer `fireflies` pulse in groups around the anchors at all three locations at twilight or night from 15 °C in winds below 3.5 m/s and gusts below 8 m/s.
- Winter Cottage `visitor` marks the right tray edge. A blue tit visits for up to ten seconds per 63 seconds in daylight below 7 m/s wind and 11 m/s gust. Use the same feeder pivot for tray and feet. Bare fallback art alone does not establish winter.

When adding a painting, omit unsupported anchors. Check that the wing arcs clear benches and the settled pose meets a flower head. Compare the feeder at rest and under crosswind, then inspect the reed lights on a dark display.

### Calibrating leafy scenes

Trace `canopy` from left to right in design coordinates. It limits cloud sampling and drawing above the open sky, while `skyline` protects the ground below. Keep the celestial `sky` polygon within that opening. Cottage `feederPosts` are the four upright centers in pixels of the 122 × 190 feeder crop. Recheck them at full resolution if the master changes. The preparation script replaces painted moon disks in the summer and autumn cottage nights with surrounding sky tones so the live moon can follow the station.

Spring Lakeside changes pier geometry between lights. Check each water outline against the deck, gaps and submerged post reflections. Keep the summer lily pads outside the wave mask. Use Gust fronts to review reed tips and tree edges, then Still water to compare fixed landmarks.


At the selected scene time, positive `snowDepth` selects snow cover. Zero keeps bare ground even during snowfall. With depth unavailable, positive `snowAmount` (from `snow`), positive `snowRate` or the shared precipitation estimate `snow possible` selects snow cover. In replay the fallback can retain evidence for up to 24 hours within contiguous observations. A zero depth, a gap, 5 °C or warmer, or four accumulated positive degree-hours ends the memory. Missing temperatures limit lookback. This is a visual heuristic only. Cold alone does not trigger it. The lab works with a single observation.

In the lab choose `snowy-winter` for settled snow or try Heavy snow with ordinary winter selected to exercise automatic selection. Snow banks partly hide Robin’s feet. Wind can lift powder and rain splashes stay on mapped wet surfaces. [lake.js](../frontend/scenery/lake.js) refracts the painted reflections through overlapping waves, with shorter ripples in the distance. Wind and gusts modulate the waves independently of rain rings. Keep both sampling and drawing inside open water when adjusting the shoreline mask. Run `node tests/lake.cjs` after building the lab to compare calm and windy motion without rain.

## Enable the bundled scene

Merge these settings into your existing weewx.conf report, retaining its current name and paths.

```ini
[StdReport]
    [[WeatherPrismReport]]
        [[[WeatherPrism]]]
            scene_package = robins-retreat
            scene_mode = animated
            scene_minutes = 30
            scene_wildlife = true
```

The same keys work under [WeatherPrism] in skin.conf. Cottage, Meadow and Lakeside rotate every three hours of archive time. The lab alone supports manual selection. Old scene_location settings are ignored. Artistic twilight spans −10° through +6° solar elevation without changing the scientific classification. Enable the station almanac for solar lighting. Unknown illumination uses the day illustration. Restart after upgrade and regenerate the named report. Check data/current.json and the nineteen WebP files in HTML_ROOT. The report generator publishes them on first run or when missing for enabled stations. Disabling scenes does not erase previously published files.

Preferences → Appearance offers the station's maximum mode and all lower modes. Animated permits static and none. Static permits none. None is the shipping default and accepts the legacy name off. Both the visitor's Reduced setting and system motion reduction cap animation at static. Stored choices are constrained again on each report. Compact layout suppresses the Overview scene. The dedicated view respects the mode limit.

## Large view and replay

Click the Overview artwork or open `./#scene-view` on a station with a scene enabled. The dedicated view uses the same mounted host, a 16:9 frame up to 1672 CSS pixels wide, available key readings and the existing timeline. Rain in this view is the selected interval amount. Overview shows the station-day sum. The Overview return link keeps the selection.

Use Replay link for a pinned observation. For example, `#scene-view?at=1791720000&sensor=outTemp&hours=24` selects the synthetic fixture's final interval. Use a published sensor and an exact retained timestamp. Returning the slider fully right resumes live updates. The artwork can remain mounted while the host changes size. A canvas renderer should observe the host size and redraw at the new dimensions. Keep controls outside the renderer because the host is itself a link on Overview.

## Stable scenery during replay

The instruments, URL and cursor follow every observation. [scene-timing.ts](../frontend/scene-timing.ts) chooses the first available interval end in each fixed window, using Unix time rather than the device clock. The default 30-minute setting gives the same scene for 10:00 through 10:29 on a one-minute UTC station. At 10:30 the renderer samples the next lighting anchor. If the archive resumes at 10:17 after a gap, that observation begins a fresh scene within the same window. Scrubbing back picks the same anchor given the same retained records. Rain, fog, snow, cloud cover, illumination effects and wind follow the selected observation after scrubbing settles. Only the location schedule and painted solar lighting use the anchor. No observation after the cursor contributes.

The painted lighting can lag the solar elevation by up to one window. A six-hour rain total may remain positive after a shower ends. Use the exact readings for quantitative information. An anchor may change when the retained week advances, an operator corrects an observation or the report first starts partway through a window.

Mount and presentation changes apply immediately. Timeline updates wait for 140 ms of quiet. The renderer keeps the previous frame until the selected illustration decodes and replaces it directly. In animated mode a new painting settles from 94% brightness to full brightness over 420 ms. The two artworks never overlap. Static and reduced motion use a direct replacement.

## Asset production

Place masters in the ignored reference/robins-retreat directory. Run `node scripts/prepare-retreat.mjs` with ImageMagick 6 and WebP support to reproduce the 45 1536 × 864 derivatives and the nine-pose lossless atlas. Source names use snowless-winter except for lakeside-winter. Snow-covered sources use snowy-winter. The script flood fills edge-connected white and a separate enclosed space between the legs, removes white matte and aligns sprites to the bottom of 192 px cells. Keep full-resolution masters outside Git. Commit only approved derivatives under [frontend/scenery](../frontend/scenery). See [artwork scope](../ARTWORK.md). Confirm redistribution rights for new contributions.

The normal build uses checked-in derivatives. It installs the 45 backgrounds in scenery/robins-retreat/ and Robin in scenery/mascots/. The standalone preview embeds all 46 as data URLs. Keep asset basenames unique for embedded lookup. Hosted stations fetch only the selected painting and mascot sheet. The service worker caches these on demand within the shell revision. An unvisited location can be unavailable offline.

## Component call and parameters

[frontend/app.js](../frontend/app.js) passes the selection to the scheduler, which calls `WeatherScene(host, input)` when the scene changes. The host is the existing `a#scene` in [frontend/index.html](../frontend/index.html), next to `#conditions`. Own only its children. Treat input as read-only. A **null input** means release the scene and hide the host. A non-null input has these properties.

| Property | Meaning |
|---|---|
| `packageId` | Local ID matching `[a-z0-9-]+`. Defaults to `robins-retreat`. Unknown IDs currently hide the scene. |
| `seed` | Integer three-hour Unix slot of the scene anchor. Stable across weather updates in that slot. |
| `timestamp` | Scene anchor interval end in Unix **seconds**. Use `new Date(timestamp * 1000)` for a JavaScript instant. |
| `timeZone` | Station IANA zone from the report, for example `Europe/Berlin`. Pass it to Intl.DateTimeFormat when interpreting the selected instant. |
| `hemisphere` | Configured `north`, `south` or `unknown`. Do not infer it from the time zone. |
| `mode` | `static` or `animated` when shown. Disabled mode sends null. Static scenes can still update when the selection changes. |
| `motion` | Boolean. False for the visitor's Reduced setting. True alone does not grant permission to animate. Also respect the operating system preference. |
| `conditions` | Scene anchor result from [analysis.ts](../frontend/analysis.ts) via `analyze(...).conditions`. Uses canonical units regardless of the visitor's display units. |

### Fields inside conditions

Missing measurements and unsupported inferences use `null`. Preserve zero. The nested objects are present even when their values are unknown. See [condition methods](conditions.md) for thresholds, observation windows and limitations.

| Field | Values and interpretation |
|---|---|
| `timestamp` | Same seconds as the outer timestamp. Use this for station-local scene time and the seed for repeatable variation. |
| `solarElevation`, `solarAzimuth`, `lunarElevation` | Computed degrees. Elevations run from −90 to +90. Azimuth runs clockwise from north around 360°. Require sky data. |
| `lunarIllumination` | Computed illuminated **percentage, 0–100**. Divide by 100 for opacity. Does not indicate waxing or waning. |
| `illumination` | `daylight` at solar elevation ≥ 0°, `twilight` down to −6°, otherwise `night` if known. |
| `season`, `profile` | Meteorological `winter`, `spring`, `summer`, `autumn` with known hemisphere and temperate profile. Configured profile is `neutral`, `temperate`, `tropical` or `arid`. |
| `sky`, `solarRatio`, `skySource` | Estimated `mostly clear`, `partly cloudy` or `cloudy`. Ratio is measured to modeled irradiance energy and can exceed 1. Source is `estimated from irradiance` when available. Darkness gives no evidence of clear sky. |
| `temperature`, `thermal`, `dewSpread` | Outdoor °C, derived `freezing`, `cold`, `mild`, `warm` or `hot`, and nonnegative air minus dew point in °C. |
| `fogPossible`, `wetGroundPossible` | Fog heuristic is true, false or unknown. Ground is true for recent positive interval rain within an hour, otherwise unknown. Neither confirms visibility or soil moisture. |
| `wind.speed`, `wind.gust`, `wind.from`, `wind.band` | Speed and gust in m/s. Source direction in degrees clockwise from north, null for calm or missing speed. Add 180° modulo 360 for downwind travel. Band is `calm`, `light`, `moderate` or `strong`. |
| `precipitation.amount`, `precipitation.rate`, `precipitation.detected` | Interval mm and mm/h. Detection is true if either is positive, null if both are missing, otherwise false. An interval total can coexist with a zero rate. |
| `precipitation.intensity`, `precipitation.phase`, `precipitation.phaseSource`, `precipitation.phaseTemperature` | Rate class `zero rate`, `light`, `moderate` or `heavy`. Estimated phase `snow possible`, `mixed precipitation possible` or `rain likely` uses `outWetbulb` first, then `outTemp`. The associated temperature in °C is null when no phase estimate is available. Phase is never a direct observation here. |
| `snowDepth`, `lightningCount` | Snow depth in **mm** and interval strike count. Neither implies an event at this exact instant. Avoid flashing effects. |
| `evidence.sky`, `evidence.phase`, `evidence.precipitation`, `evidence.fog` | Nullable descriptions of the model, temperature basis, available rain channels and fog inputs. Use the structured fields for drawing. |
| `evidence.ground` | Unix seconds of the last positive interval rain retained by the event scan, or null. This can predate the one-hour ground heuristic. |

The call does not supply raw observations, coordinates, interval duration, freshness, replay flag or viewport. Avoid inferring these from the browser clock. If a new renderer needs more information, extend the shared analysis and caller explicitly and document its privacy and replay behavior.

## Extending the package

1. Inspect [the manifest](../frontend/scenery/robins-retreat/manifest.json). Its 560 × 315 design grid scales to the full illustration. Fields merge in order from package defaults through location base, appearance base and individual light. Arrays replace whole arrays. Use null to disable inherited details. Add an appearance key matching the classifier or snowy-winter and provide day, twilight and night assets. Unsupported appearances use the package fallback.
2. Trace safe sky and water polygons inside clear areas. Leave room for branches, buildings, posts and reflected bank edges. [surfaces.js](../frontend/scenery/surfaces.js) feathers both sampled pixels and destination edges. The sky polygon bounds celestial placement. The separate skyBanks arrays describe the left and right limits of atmospheric motion with [x,y] pairs in ascending y order. Vegetation rectangles use x, y, width and height. Place the base of each tuft at the bottom of its rectangle and leave space above its tips. The optional fogOpening pair specifies horizontal center and span in grid units. Fit it to distant terrain visible between foreground silhouettes. Smoke uses an origin, windows use center and radius, puddles use center and two radii. The facing angle is an artistic viewing direction in degrees clockwise from north.
3. The seed fixes the perch across Overview and the expanded view. The compositor shifts the image and canvas crop together to leave room for the feet and hop path. Verify with node tests/scene-continuity.cjs. Character anchors use foot x, foot y, sprite width and optional bottom occlusion depth. Omit mascot or set null to disable. Register an atlas in [mascot.js](../frontend/scenery/mascot.js) with pose indices, timing and activity definitions. The bird flies in and out using two wing silhouettes, keeps its facing during a visit and follows a sequence of hops, pecks and rests. Its scale is limited by the depth of its anchor. Poses are discrete. Avoid morphing unrelated drawings.
4. For another package register the manifest in [package.js](../frontend/scenery/package.js), update sceneAllowed in app.js and lab location choices, station validation in settings.py and localized labels in scene.js. Extend the flat file inventory in install.py, report.py and the service worker cache allowlist. No external runtime resources are needed.
5. The shared Canvas 2D compositor keeps a decoded background and a transparent overlay. It caps the drawing surface at 1536 pixels wide and targets 24 frames per second. Intersection and visibility events suspend the loop. Static draws on input or size changes only. Without a canvas context the graded image remains. The null call disposes observers, animation callbacks and backing storage.

## Animation direction

Zero or missing sustained wind stops the feeder, branches, grass, cloud drift and wind-driven waves. Smoke still rises and precipitation and Robin retain their independent motion. Wind direction is projected relative to the view. A headwind therefore leaves rain nearly vertical. Gusts modulate the strength of the breeze.

[wind.js](../frontend/scenery/wind.js) projects velocity onto cross-view and depth axes. A shared, time-based gust envelope varies across the grid. The timing of individual gusts is illustrative. Integrating the fall and drift distances keeps particles moving through changes in speed. Missing direction supplies no directed transport. Static uses a fixed sample. Replaying a timestamp restores the weather, lighting and location, while the animated phase remains local to the running scene.

[vegetation.js](../frontend/scenery/vegetation.js) tapers movement to zero at patch borders and root lines. A traveling bend reaches adjacent stems at different phases. The branch pass adds vertical deflection and the snowy appearance reduces flexibility. The image is sampled from an unchanged source each frame. Keep patches clear of rigid objects even when a branch crosses them. This is a local approximation, without individual branch segmentation.

[lake.js](../frontend/scenery/lake.js) displaces reflections with three wave scales. Distance shortens the visible wavelengths and reduces the amplitude. All four bilinear source taps and the destination must lie in the water mask. Wind modulates short crest highlights independently of the circular rain rings. The celestial pass draws a narrow trail of light only for a disk that clears the sky polygon. Use a separate water outline per painting. Trace the bank, pier deck, tips of posts, waterline under the deck and reed beds. The six Lakeside outlines now have 76 vertices each. Masked water includes the post reflections. Keep solid timber stationary. Optional pilings entries [x, y, radius] emit paired light and dark ripple arcs where wind-driven waves meet a post. The lake check samples open water, three reflections, a post and the deck independently. The displacement budget follows the rendered width in three tiers, with a tighter cap on water than vegetation.

[sky.js](../frontend/scenery/sky.js) extracts moving RGB cloud texture at scene setup. Trace the ridge in skyline [x,y] pairs sorted by increasing x and the two skyBanks sorted by increasing y. Leave fixed structures outside. Contrast checks guard branches and stars. For an uninterrupted open area extending to the right edge, openSkyFrom can relax that guard for bright cloud edges during day and twilight. Check each painting before using it. Missing scanline segments are reconstructed from adjacent sky samples. Movement tapers near exclusions. Branch patches also attenuate their sky pixels.

The renderer moves two offset samples of this same sky texture, exchanging their weights to bound travel. Layered noise changes the local light. Wind relative to the camera controls lateral motion and perspective. The texture refreshes at most about 15 times per second. Inspect the ridge, feeder and fine twigs when reversing the wind. A single painting has finite detail. Long playback can reveal repeated shapes, and protected areas remain partly still.

Smoke uses [x, y, optional scale]. The distant meadow house uses about 42% of the cottage plume scale. Its cleanPlume option reconstructs the hillside under the original smoke once at animated setup. [plume.js](../frontend/scenery/plume.js) assumes the original trail rises towards the right. Check its footprint when replacing a painting. Static views retain the original meadow smoke.

[feeder.js](../frontend/scenery/feeder.js) traces the roof, posts, chain and seed around the cottage hook. Coordinates are local to a 122 × 190 crop of the 1536-pixel derivatives. Check every lighting variant at maximum swing when replacing a painting. The sky beneath the hardware is interpolated from adjacent pixels. Static mode skips these passes.

Run `node tests/retreat.cjs` to sample calm movement through the application. In the lab check Cottage at solar altitude 16° and azimuth 202° for a halo crossing the sky mask. Compare calm and windy lake reflections without rain.

When fog is possible, [fog.js](../frontend/scenery/fog.js) uses three depth planes of tinted wisps around a location-specific valley opening. Near-ground banks skim fields or water. Each bank thickens and thins independently even in calm air. Crosswind adds translation. This is a depth approximation, so some haze can reach foreground objects. It does not estimate visibility. Static rendering freezes the density field.

## Weather interpretation

[weather.js](../frontend/scenery/weather.js) uses the shared conditions. Optional cloudCover is published cloudcover in percent. Otherwise the sky estimate controls grading. Rain rate below 0.5 mm/h uses a fine drizzle treatment. The air temperature adds a restrained cool or warm tint with 12 °C as the neutral point. The tint peaks near the horizon, weakens at night and disappears for missing air temperature. This is an artistic choice.

The classifier uses wet bulb first, then air temperature. In the mixed range above 0 through 2 °C the illustrated flake share falls from about 78% to 22%, leaving both types visible. Direct snow evidence keeps that share at least half during mixed conditions. With no temperature basis a forced mixed lab scene uses half. Wet flakes fall faster than dry flakes. Only the liquid share drives splash frequency. Particle counts do not estimate liquid equivalent or measured snow fraction. Try Wet snow & rain, then adjust temperature using Automatic phase. Mist uses possible fog and precipitation. A diffuse pulse requires interval lightning counts. Wind direction is projected against the artistic viewing direction. Moon azimuth in degrees and waxing state come from the same optional geometry as lunar altitude. Celestial accents appear only within the protected sky region. Stars are decorative. These are illustrated cues and cannot establish actual visibility, cloud location or lightning timing.

## Build and verify locally

With the [Linux environment](packages.md) installed, run from the repository root.

```sh
. .venv/bin/activate
python scripts/build.py
python -m http.server 8080 --bind 127.0.0.1 --directory dist/preview
```

Open the modular preview and compare it with dist/WeatherPrism.html. With Playwright installed run `node tests/retreat.cjs` for 45 weather captures and mode limits, then `node tests/scene.cjs` for replay and motion. Inspect both scene sizes, reduced motion, foreground boundaries and actual asset requests. Use `bash scripts/packages.sh` for release verification.

## Interactive scenery lab

Run `npm run lab` after installing the project dependencies. Open `dist/preview/scenery-lab.html` directly in a browser. Rebuild after changing code or artwork. The file embeds the local derivatives, requires no server and is excluded from all installation packages. It uses synthetic data and separate controls. Station preferences and observations remain untouched.

Choose a preset and location, then adjust the weather or celestial inputs. Lighting sets a representative solar elevation. The shared classifier determines twilight, possible fog and automatic precipitation phase. The lab estimates dew point from relative humidity and temperature using the Magnus approximation. Selecting a precipitation type explicitly overrides phase for visual inspection. Spring shower, Summer evening and Autumn storm select their corresponding seasons. Heavy snow starts from winter. Other presets retain the season selector so you can compare the same painting under different weather.

For a motion review, compare **Still water** and **Gust fronts** at Lakeside. Check reflections below the village and the edges of the jetty. Switch to **Moonlight** to inspect the broken highlight. Try **Valley mist** at Meadow for calm density changes, then add a crosswind. At Cottage compare the chain and chimney against **Rainy night** and **Heavy snow**. Check both winter ground states and all three light levels before calibrating a new location.

Use Original or drag the comparison slider. Show mappings draws sky and water polygons in cyan, vegetation in green, emitters and puddles in orange and numbered mascot anchors in white. Robin controls let you pin an individual pose and location. Effect layers isolate individual rendering passes. Static mode freezes animation and starts enabled under reduced motion. Reset restores the opening state.

FPS counts canvas draws and draw time measures JavaScript submission costs, excluding final GPU composition. Particle counts cover rain and snow. Expand Renderer input to inspect the synthetic scene request. Run `node tests/lab.cjs` with Playwright available for a browser smoke test.

## Protecting foliage in moving clouds

For Summer Cottage daylight, `protectLeaves` in the lighting override guards green, warm and dark pixels within the sky banks and expands the exclusion by two scene units. The renderer reconstructs the source scanline between valid cloud samples and leaves the protected destination transparent. Inspect branches with just the cloud layer active before applying this daylight rule to another painting. A warm sunset might otherwise be mistaken for foliage.

## Holiday effects

Robin’s Retreat uses the selected observation (`observedAt` in Unix seconds) in the station’s time zone. The painting uses the coarser `timestamp` anchor. Visitors replaying other dates see the effects for those dates.

- December 24–26 inclusive brings colored lights to twilight and night in both winter appearances. Each location defines `garlands` as arrays of start x/y, end x/y and midpoint sag on the scene grid.
- On December 31 at night, small firework groups appear about every 14 seconds in any season. The sky polygon clips each burst. Set `burst` to center x/y and radius. These decorations are independent of measured lightning.
- Static and reduced-motion scenes hold a still composition. No extra images are downloaded. The mascot’s day and night sprite sheets are shaded once on demand and reused without relying on canvas filter support.

In the lab, enable **Christmas lights** or **New Year’s Eve fireworks** under Landscape to preview the effect on any date. The switches choose compatible lighting when enabled. Change location or snow cover to inspect individual variants. Both switches can be active together for inspection.
