# Authoring a WeatherPrism scene

This guide describes WeatherPrism 0.15.0. Choose the smallest change that fits your artwork.

| Goal | Where to work |
|---|---|
| Show the included Robin’s Retreat | Enable the scene in the report configuration below. |
| Replace the illustration and keep the existing behavior | Change the source PNG and captions, then rebuild. |
| Respond to weather, light or historical time | Add a local renderer and connect it at both selection points below. |

The browser renders the scene inside the Overview hero and the dedicated scene view. WeeWX publishes the inputs and files. A package ID selects code compiled into the app. There is no runtime plugin directory, remote script loader or URL setting for artwork. The larger [iteration 15 plan](roadmap.md) describes future capabilities.

## Enable the bundled scene

Merge the inner options into the existing report in weewx.conf. Keep the station's own report name and HTML_ROOT.

```ini
[StdReport]
    [[WeatherPrismReport]]
        skin = WeatherPrism
        HTML_ROOT = /var/www/weatherprism
        [[[WeatherPrism]]]
            scene_mode = animated
            scene_package = robins-retreat
            scene_minutes = 30
            density = experience
```

The same four keys can go directly under `[WeatherPrism]` in skin.conf. Report overrides take precedence. The installed default is `off`. Use `static` for a still or `animated` for a gentle light effect. The illustration stays mounted. Solar elevation controls dusk and night shading when sky data is published. With no sky data the picture keeps its original lighting. In visitor preferences choose Experience density. Compact mode hides the Overview illustration. A direct scene link still works when the report enables the renderer. The scene is available during Overview replay and absent on Observations.

After an upgrade or configuration change restart WeeWX as appropriate and regenerate the named report, for example `weectl report run WeatherPrismReport` as the service user. Check the published `data/current.json` preferences and load `concept.webp` next to `index.html`. With the example path this is `/var/www/weatherprism/concept.webp`.

## Large view and replay

Click the Overview artwork or open `./#scene-view` on a station with a scene enabled. The dedicated view uses the same mounted host, a 16:9 frame up to 1672 CSS pixels wide, available key readings and the existing timeline. Rain in this view is the selected interval amount. Overview shows the station-day sum. The Overview return link keeps the selection.

Use Replay link for a pinned observation. For example, `#scene-view?at=1791720000&sensor=outTemp&hours=24` selects the synthetic fixture's final interval. Use a published sensor and an exact retained timestamp. Returning the slider fully right resumes live updates. The artwork can remain mounted while the host changes size. A canvas renderer should observe the host size and redraw at the new dimensions. Keep controls outside the renderer because the host is itself a link on Overview.

## Stable scenery during replay

The instruments, URL and cursor follow every observation. [scene-timing.ts](../frontend/scene-timing.ts) chooses the first available interval end in each fixed window, using Unix time rather than the device clock. The default 30-minute setting gives the same scene for 10:00 through 10:29 on a one-minute UTC station. At 10:30 the renderer receives new evidence. If the archive resumes at 10:17 after a gap, that observation begins a fresh scene within the same window. Scrubbing back picks the same anchor given the same retained records. No later sample contributes to the scene.

The renderer can lag actual conditions by up to one window. Short events can fall between anchors. Use the exact readings for quantitative information. An anchor may change when the retained week advances, an operator corrects an observation or the report first starts partway through a window.

Mount and presentation changes apply immediately. Timeline updates wait for 140 ms of quiet. Revisiting the displayed window cancels pending work. A refreshed report with identical scene inputs keeps the running scene intact. The browser does not queue intermediate animations. Robin’s Retreat uses two opacity layers with 650 ms transitions in animated mode. The ambient light cycle runs independently. Static mode and reduced motion skip the fades.

Reuse the renderer and its animation clock across calls. Use the hourly seed for optional variation such as cloud placement. Keep terrain fixed. For an asset change, prepare the replacement offscreen, reject outdated completions and blend only after decoding succeeds. Retain the old layer until the replacement is visible. The current scheduler supplies timing and data. A custom renderer owns its internal transitions.

## Replace just the illustration

1. Supply a licensed PNG at [reference/robins-retreat-concept.png](../reference/robins-retreat-concept.png), or change **both** source references in [scripts/build.py](../scripts/build.py). Keep the existing ID for a private artwork swap. Update the image description and visible caption in [frontend/scene.js](../frontend/scene.js) and their [translations](localization.md). Record the artist, permission and required attribution separately from the code license.
2. Compose around 16:9 with generous margins. The desktop frame can approach 2:1. The image fills its box with `object-fit: cover` and a focal point of 55% across and 60% down. Keep important details away from the lower-left caption. Check [frontend/style.css](../frontend/style.css) for the responsive rules.
3. Rebuild as described below. The standalone HTML embeds the PNG through `meta#concept`. The modular preview and installed app use `./concept.webp`, encoded at quality 83. Check both versions before approving the crop and compression.

The standard Debian installation places the source WebP at `/etc/weewx/skins/WeatherPrism/concept.webp`. Other layouts use the configured skin directory. With static or animated mode enabled, [report.py](../bin/user/weatherprism/report.py) atomically copies the file from the skin on the generator's first run or if the destination is missing. Editing the published copy alone is temporary. Disabling the scene does not delete previously published artwork.

## Component call and parameters

[frontend/app.js](../frontend/app.js) passes the selection to the scheduler, which calls `WeatherScene(host, input)` when the scene changes. The host is the existing `a#scene` in [frontend/index.html](../frontend/index.html), next to `#conditions`. Own only its children. Treat input as read-only. A **null input** means release the scene and hide the host. A non-null input has these properties.

| Property | Meaning |
|---|---|
| `packageId` | Local ID matching `[a-z0-9-]+`. Defaults to `robins-retreat`. Unknown IDs currently hide the scene. |
| `seed` | Integer Unix hour of the scene anchor. Stable across half-hour updates within that hour. |
| `timestamp` | Scene anchor interval end in Unix **seconds**. Use `new Date(timestamp * 1000)` for a JavaScript instant. |
| `timeZone` | Station IANA zone from the report, for example `Europe/Berlin`. Pass it to Intl.DateTimeFormat when interpreting the selected instant. |
| `hemisphere` | Configured `north`, `south` or `unknown`. Do not infer it from the time zone. |
| `mode` | `static` or `animated` when shown. Treat `off` as disabled. Static scenes can still update when the selection changes. |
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
| `precipitation.intensity`, `precipitation.phase`, `precipitation.phaseSource` | Rate class `zero rate`, `light`, `moderate` or `heavy`. Estimated phase `snow possible`, `mixed precipitation possible` or `rain likely` uses `outWetbulb` first, then `outTemp`. Phase is never a direct observation here. |
| `snowDepth`, `lightningCount` | Snow depth in **mm** and interval strike count. Neither implies an event at this exact instant. Avoid flashing effects. |
| `evidence.sky`, `evidence.phase`, `evidence.precipitation`, `evidence.fog` | Nullable descriptions of the model, temperature basis, available rain channels and fog inputs. Use the structured fields for drawing. |
| `evidence.ground` | Unix seconds of the last positive interval rain retained by the event scan, or null. This can predate the one-hour ground heuristic. |

The call does not supply raw observations, coordinates, interval duration, freshness, replay flag or viewport. Avoid inferring these from the browser clock. If a new renderer needs more information, extend the shared analysis and caller explicitly and document its privacy and replay behavior.

## Add a second local component

The example uses CSS painted in a child element to test selection and replay without new image assets. It stays still in both modes. The ID is `local-sky`.

**1. Create `frontend/local-sky.js`.** Retain the same element across updates. Use a neutral fallback for unavailable astronomy.

```js
const skies = {
  daylight: 'linear-gradient(#4588bd, #cbe8f6)',
  twilight: 'linear-gradient(#374775, #f8b585)',
  night: 'linear-gradient(#101834, #334867)'
}

export function localSky(host, {timestamp, conditions}) {
  let layer = host.querySelector('.local-sky')
  if (!layer) {
    layer = document.createElement('div')
    layer.className = 'local-sky'
    layer.setAttribute('aria-hidden', 'true')
    host.replaceChildren(layer)
  }
  layer.dataset.observedAt = String(timestamp)
  layer.style.background = skies[conditions.illumination] ?? '#657886'
  host.hidden = false
}
```

Add `.local-sky { position: absolute; inset: 0; }` to `frontend/style.css`. The parent already reserves the scene area.

**2. Allow the ID in `frontend/app.js`.** In the `sceneAllowed()` function, replace only the final package equality check with the expression below. Retain the mode guard and the separate Overview density check.

```js
['robins-retreat', 'local-sky'].includes(d.preferences.scene_package || 'robins-retreat')
```

**3. Dispatch in `frontend/scene.js`.** Add `import {localSky} from './local-sky.js'` at module scope. Insert the following branch at the start of `WeatherScene`, before its existing rejection of other IDs. Leave the existing null cleanup and Robin’s Retreat code in place.

```js
if (input?.packageId === 'local-sky' && input.mode !== 'off' && input.timestamp != null) {
  host.classList.remove('ambient')
  return localSky(host, input)
}
```

**4. Select and preview.** Set `scene_package = local-sky` in the report. For the synthetic preview add `scene_package="local-sky", scene_mode="static"` to the `OPTIONS` dictionary in [fixtures/station.py](../fixtures/station.py) in a development checkout. Rebuild. Restore the fixture defaults before running the standard Robin’s Retreat browser checks. The module ships through the static import in the Vite bundle. This example still requires the existing concept.webp in the skin because the current generator copies it for either enabled mode.

### Production renderer checklist

- Keep the mounted canvas, SVG or image on slider changes. Update from the selected input only. Reject late asset loads for obsolete selections. A failed asset should hide the scene and leave all measurements usable.
- If animating, require `input.mode === 'animated' && input.motion && matchMedia('(prefers-reduced-motion: no-preference)').matches`. Handle preference changes. Pause while hidden or offscreen. Draw one frame in static mode. On null input or package switch cancel animation frames and detach observers and listeners **before** replacing children. An empty host alone cannot cancel a timer.
- Keep decorative layers out of the accessibility tree. Provide localized captions or descriptions where meaningful. Keep actual measurements available in the instruments.
- For extra files, include them in [scripts/build.py](../scripts/build.py) compilation, ASSETS and preview handling, [install.py](../install.py) skin inventory and the report publication step. Resolve published files relative to the app root so station subdirectories work. Embed assets separately for standalone HTML. Review [sw.js](../frontend/sw.js) if offline art is required. The default shell does not precache concept.webp. Avoid external dependencies and runtime downloads of executable code.

## Build and verify locally

With the [Linux environment](packages.md) installed, run from the repository root.

```sh
. .venv/bin/activate
python scripts/build.py
python -m http.server 8080 --bind 127.0.0.1 --directory dist/preview
```

Open [the modular preview](http://127.0.0.1:8080/) and compare it with `dist/WeatherPrism.html`. Scrub across sunrise, sunset and missing input. Inspect `#scene` for a single retained child layer and changing `data-observed-at`. Switch to Observations and back, test Compact and Reduced, and check mobile and large desktop crops. If the installed site still shows the previous scene, verify the published preferences and files first, then close old PWA tabs so the new worker can activate. Use `bash scripts/packages.sh` to rebuild and verify all installation formats before distributing a custom build.
