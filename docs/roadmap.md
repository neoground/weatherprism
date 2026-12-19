# WeatherPrism engineering roadmap

## Path to 1.0

- **0.28.0 · Visual polish and everyday usability.** Refine time navigation, chart inspection, responsive spacing and hierarchy across themes. Keep displays inexpensive to run.
- **0.29.0 · Weather intelligence and personality.** Connect observations, unusual local conditions, postcards, noteworthy days and historical summaries using station data. No external forecasts.
- **0.30.0 · Final scenery and performance review.** Review long playback, low-power and reduced-motion displays, seasonal and astronomical changes and masks. Freeze the scene authoring contract. Defer new collections.
- **0.31.0 · Localization and documentation freeze.** Review all six languages. Inventory Markdown across the entire repository. Consolidate current knowledge into one coherent v1.0 documentation set, remove superseded development notes, iteration reports and obsolete decisions from the working tree and retain history in Git. Verify references, installation, requirements, defaults, troubleshooting, migration, customization, API, methods, updated performance measurements, licensing and attribution.
- **1.0.0 · Release preparation.** Run regression checks, review the GitHub workflow and packages, and complete maintainer review before publication.

## Background and deferred work

- 0.22.0 delivered the [documentation source index](guide.md), [deployment requirements](deployment.md) and [refreshed measurements](performance.md). 0.23.0 and 0.24.0 refine the existing winter scenery, including cloud transport, the meadow chimney, mixed precipitation and pier reflections. 0.25.0 adds all 27 spring, summer and autumn paintings. 0.26.0 refines the individual paintings and introduces optional [decorative wildlife](scene-authoring.md#decorative-wildlife). Review motion and density on physical station displays.
- 0.27.0 implements the [station and release brief](next-iteration.md), including draft-only automation. Check the first authorized tag run and user-facing language on real stations. Review low-wind lake motion and loading feedback on physical displays.
- **Small airfields:** use an existing Davis/WeeWX station as an informational dashboard example, not an aviation reporting mode. Track remote access, all-sky imagery and alerts separately as possible Observatory work.
- Interface packs now cover English, German, French, Spanish, Portuguese and Italian. Review the localized experience as part of 1.0 polish.
- Backlog only · further station diagnostics. Retain the current manual and internal Playwright workflow. No additional browser infrastructure, automated historical cleanup or native qualification project. After major publication changes operators should clean and reprovision the webspace. The maintainer reports successful DEB upgrades and RPM use on a test VM.

## Robin’s Retreat scenery roadmap · 0.23.0–0.26.0 baseline

Historical scope for the shipped scenery cycle, retained for follow-up tuning. The next implementation pass does not reopen seasonal asset production. See the [scene authoring guide](scene-authoring.md) and current handoff for what shipped and what still needs device review. A season is complete without optional wildlife.

### 1. Refine the existing scenes and motion

Use Cottage, Meadow, and Lakeside in bare and snowy winter as the reference set. Review each location in daylight, twilight, and night, not just the easiest painting.

- **Masks and vegetation.** Revisit both source and destination masks and their feathering. Keep buildings, shorelines, fine branches, and other fixed silhouettes still. Tune anchored motion for grass, reeds, and branches so foreground and background do not sway together as a single sheet. Check the feeder, smoke, and wet-surface effects against the same edges.
- **Clouds and lighting.** Refine the existing drift rather than replace it by default. Give near and distant sky layers different motion; avoid obvious repetition, hard mask edges, or unintended movement in treetops and roofs. Check that moving shadows, glow, and precipitation sit naturally over the painting.
- **Lake and fog.** Refine the lake’s reflection motion, with quiet water in calm weather, coherent wind-driven ripples, and rain rings kept distinct. Do not bend the bank or jetty. Let illustrated fog gather, thin, and flow in banks at different depths rather than just sliding a fixed texture. In calm conditions, slow local density changes can suggest fog without inventing a wind direction. Keep fog tied to possible fog in the existing conditions model; it is not measured visibility.
- **Ready to proceed when:** calm, breezy, gusty, wet, and foggy examples look coherent in the scenery lab and in both Overview and the expanded scene. Scrubbing back to a reading should reproduce the same scene selection and weather cues. Static and reduced-motion views must remain still and legible. Use the existing [surface](../tests/surfaces.cjs), [lake](../tests/lake.cjs), [Retreat](../tests/retreat.cjs), and [scene-continuity](../tests/scene-continuity.cjs) tests as regression checks.

### 2. Complete spring, summer, and autumn

Add the remaining sets for Cottage, Meadow, and Lakeside: day, twilight, and night for each season (27 variants). Preserve visual continuity across the places, their lighting, and the landmarks that define them. Prepare approved WebP derivatives and keep master artwork separate.

- Wire the appearance keys through the package manifest and existing season, illumination, and replay selection. Map each painting’s sky, vegetation, water, and other anchors where applicable. Apply the same refined base effects as in winter so the new seasons are animated scenes, not still-image swaps.
- Keep the existing fallbacks for missing or unknown inputs. Check both hemispheres through the station’s season classifier and verify that an old observation selects its own season and lighting, not the visitor’s current season.
- **Ready to proceed when:** every new variant is selectable in the [scenery lab](scene-authoring.md#interactive-scenery-lab), a configured station chooses it correctly, and the corresponding assets ship in both the standalone preview and installed skin. Verify the asset inventory, on-demand loading, and that off, static, reduced motion, and the existing winter scenes still work.

### 3. Add optional wildlife and ambient details

After the base polish and season sets are complete, add a separate decorative pass. Try sparse butterflies and other insects in spring and summer, fewer in autumn, and occasional fireflies around sheltered summer lakeside vegetation at twilight or night. Winter could have occasional birds visiting the cottage feeder. Small, localized particles are welcome where they belong in the scene, not as a constant overlay.

Gate the details by place, season, lighting, and weather. Keep them sparse, reproducible in the lab, and independently suppressible without changing the base renderer or the weather data. They should never appear to be sightings measured by the station. Respect the current render budget, offscreen suspension, and motion settings. Seasonal artwork and existing weather effects must work without the decorative pass.

## Historical planning baseline

This material records earlier goals and evidence. The priorities above supersede the old open checkboxes and release assumptions. See [handoff](handoff.md) for current delivery status.

Planning baseline 14 December 2026, following [0.8.0a1](handoff.md). This is an internal working agreement. All acceptance criteria below describe future work unless explicitly identified as existing. Keep the product and scientific requirements in ../spec. This sequence supersedes earlier scheduling for final art, public documentation and packaging.

## 09 · Station configuration and optional media

Make the merged WeeWX configuration authoritative. Ship conservative defaults, commented examples, diagnostics with exact option paths, and tests for overrides, invalid values and upgrades. Separate publication permission, page visibility and local preferences. Never silently widen a publication allowlist. Record which settings enter public JSON. Cover station identity, branding, navigation, instrument order, charts, observation metadata, language and units, analytics, refresh, technical diagnostics and scene selection. Exercise home, agricultural, education, wind, technical and privacy-focused examples against fixtures.

### Current overview only

Two independent optional slots, Webcam and Radar, disabled by default. Accept a station-relative image or HTTPS image for either, plus an animated radar image. Proposed options per slot are enabled, source, localized label and alternate text, attribution, optional source link and refresh interval. For animation include a still poster and an explicit playback control. No iframe, arbitrary HTML, script, provider account or server proxy.

- Mount only on Overview when following Latest. Explicit pinned links remain replay at the last point. Dragging the slider fully right resumes Latest. Unmount on navigation or scrubbing. Never show these as historical evidence, use them to infer weather, or include them in offline snapshots or shell caches.
- Request nothing when disabled. Validate protocols and reject embedded credentials. URLs are public. Document third-party requests, attribution and provider refresh limits. Avoid sending a referrer. Avoid arbitrary cache-busting on signed URLs.
- Reserve aspect ratio, lazy-load when visible, pause refresh while hidden, stop animation offscreen and respect reduced motion. Show a still or a deliberate play action when motion is restricted. Prevent overlapping requests and discard late results. Provide an accessible unavailable state and bounded retry. Distinguish retrieval time from capture time. Never use the station timestamp as a camera timestamp.
- Test neither, each and both slots, slow and broken sources, offline recovery, navigation, replay, mobile layouts and reduced motion. Assert request counts and absence of media in application caches using local fixtures.

## 10 · WeeWX integration and three local release artifacts

Produce a Debian package (.deb), an RPM (.rpm) and the existing standard WeeWX extension ZIP for manual installation with `weectl extension install <archive.zip>`. The ZIP is also the route for Python virtual environments. Only the extension ZIP exists today. No repository hosting is required.

Build the compiled frontend, generator, default skin and notices once. Derive each artifact from a common inventory. Map the release version to each package manager's ordering rules and test alpha-to-stable upgrades. No frontend build on the station. Verify actual [WeeWX layouts](https://www.weewx.com/docs/5.5/usersguide/where/) and [extension commands](https://weewx.com/docs/5.2/utilities/weectl-extension/) against installed target versions before fixing paths or dependencies.

- Native packages own their files. Avoid dual ownership by the package manager and extension installer. Detect an existing installation through the other route and explain safe migration. Provide a report configuration example and explicit activation. Preserve the existing disabled-by-default policy. Never overwrite operator settings or silently restart a station.
- Exercise fresh installation, enablement, scheduled generation, second publication, customized upgrade, rollback, removal, reinstall and native purge semantics. Compare archive contents before and after maintenance. Preserve station data, unrelated skins and operator files. Document generated public files that remain and safe cleanup.
- Verify service-user permissions, non-default output and binding, time zones, missing optional dependencies, sensor discovery, archive-only and computed-only observations, SQLite and MariaDB. Treat XTypes as explicit opt-ins with tested units and aggregation. Record unsupported cases.

## 11 · Internal engineering and API reference

Write alongside every implementation. Use this milestone to reconcile the accumulated material with the running product. Keep iteration logs as historical evidence. Maintain a current index and flag obsolete claims. A later editorial task will create the operator documentation and public API reference from these notes and the final source.

Capture option types, defaults, precedence, failure modes, privacy, reproducible examples and test references. Record installation layouts, package ownership, migration from NeoWX Material, rollback, provisioning, serving below a prefix, transfer ordering, CORS, cache behaviour, troubleshooting and recovery. Update architecture, contributor workflows and the feature verification matrix.

For each API change record producer and consumer, endpoint, schema version, example payload, canonical units, timestamps, coverage, missing values, errors, revision semantics, retention, access controls and compatibility. Use generated fixtures to test reader examples. Keep synthetic standalone data distinct from the deployed API. Continue implementing and testing the API now. Defer public presentation and editorial polish.

## 12 · Test environments, performance and diagnostics

Start environment preparation in 10. Supply repeatable provisioning and fixture commands before requesting a host. Use disposable synthetic archives. No production credentials or network publication.

| Environment | Purpose |
|---|---|
| Docker, Debian and RPM-based targets | Repeatable builds, dependency checks, package inventory, CLI smoke tests and database matrix |
| Clean Debian-family and RPM-family VMs with native WeeWX packages | Service lifecycle, ownership, upgrades, package conflicts, scheduled generation and HTTP hosting |
| Python virtual environment | Independent ZIP installation, update and removal via weectl |
| Resource-limited container or VM | Repeatable CPU and memory comparisons. Confirm on ARM hardware before claiming Raspberry Pi performance |

Select exact distributions and supported Python versions after checking available upstream packages. Record image versions, CPU, memory, storage, database and fixture seed. Use a representative baseline plus isolated stress cases for 1/5/10-minute intervals, 10/50/150 sensors and 1/10/25 years. Estimate disk use before combining extremes. Measure first build, incremental update, unchanged regeneration, corrected history, peak memory, bytes rewritten and transferred, page load and prolonged refresh. Separate publication time from actual observation changes before optimizing revision checks. Include DST, outages, sensor replacement, stale values, battery and reception diagnostics. Record raw results and define budgets from measurements.

## 13 · Scientific depth

Extend quality indicators, record books, monthly and annual summaries, temperature thresholds, degree days, wet and dry periods, rainfall intensity, wind climatology, calendar comparisons and supported sunshine estimates. Require sufficient coverage for normals. Document methods and uncertainty. Test reference calculations, unit invariance, irregular intervals, both hemispheres and replay isolation.

### Advanced Almanac

- [ ] Inventory the extended almanac fields available through WeeWX with PyEphem. Compare them with the current view and expose supported details in an expandable section. Candidates include lunar rise, transit and set, upcoming phases, equinoxes and solstices. Verify station-local dates, replay context, polar cases, absent events and fallback without PyEphem. Keep location disclosure under operator control.

## 14 · Interaction and visual review

Review mobile, tablet and desktop in light and dark modes, English and German, sparse and dense stations. Check keyboard navigation, screen readers, contrast, reduced motion, load failures, offline recovery, Safari, Firefox and Chromium. Retain screenshots and distinguish emulation from physical device checks.

### Maintainer review · open UX checks

These are reported symptoms and requested improvements. Reproduce the issues before marking fixes verified.

- [ ] **Timeline flicker.** Scrub rapidly, step by keyboard and play through a day boundary. Keep the scene mounted across observation changes. The concept art should remain visible without blank frames, flashing or repeated image loads. Verify this with the current preview before the final artwork arrives.
- [ ] **Stable observation layout.** Find labels, readings and contextual text that wrap and move surrounding instruments. Reserve space or adapt the layout so the timeline, chart and controls stay put as values change. Test long German labels, alternative units, missing values, narrow screens and enlarged text without clipping information.
- [ ] **Archive permalinks.** Month and year selections should update the address. Copy the March 2026 link into a fresh tab, reload it and navigate Back and Forward. Verify the same period and a useful recovery path for unavailable dates. Audit other navigable views, especially Climate and Almanac, for lost selection state. Preserve existing replay links and subdirectory hosting.
- [ ] **Climate recovery.** Keep a visible, keyboard-accessible reset or return action even when a comparison has no eligible data. Restore a browsable selection without reloading. Test incomplete months, a first year without prior data and a station with no eligible comparison at all.
- [ ] **Wind direction at a glance.** Pair numeric bearings with a localized compass abbreviation or clearly defined source-direction arrow wherever space allows, including chart inspection. Check north wrap, calm, missing bearings and the distinction between wind and gust direction.
- [ ] **Motion and atmosphere.** Review chart changes, instrument updates, theme changes and navigation together. Use subtle transitions where they help the eye follow a change. Keep rapid scrubbing responsive, avoid implying intermediate readings or bridging data gaps, and respect reduced motion. Review the overall premium feel in both themes on phone, tablet and desktop.
- **Scene placement updated in 0.11.0.** Overview links to a dedicated scene view as of 0.14.0. Keep Observations focused on measurement and replay. The future renderer should fit a 16:9 viewport with safe margins. Earlier panorama notes below are historical.


## 15 · Scene component and authoring contract

Start the input model in 09 and extend it with 13. Finish the component, fixtures and internal authoring notes here. Final rendering, animation and additional artwork belong to a separate cycle. No marketplace, runtime code downloads or general plugin SDK.

The [scene authoring guide](scene-authoring.md) covers the current implementation. The bundled component in frontend/scene.js receives packageId, timestamp, seed, timeZone, hemisphere, mode, motion and conditions from frontend/app.js. It dispatches the 18 winter variants through a shared 2D compositor and configurable scene timing. Preserve frontend/analysis.ts as the source of meteorological inference. Define a shared typed input and a small adapter for locally bundled renderers.

| Input | Meaning |
|---|---|
| Selection | Archive interval end in Unix seconds, duration, station IANA zone, latest or replay, freshness and deterministic seed |
| Presentation | Package ID, optional setting within the package, off/static/animated mode, motion preference, viewport and visibility |
| Sky | Solar and lunar geometry where available, illumination, season, climate profile, estimated cloud state and evidence |
| Air and wind | Temperature in °C, dew point spread, possible fog, speed and gust in m/s, source bearing clockwise from north |
| Water and ground | Interval precipitation in mm, rate in mm/h, estimated phase and basis, last wet evidence, possible wet ground, snow depth and interval lightning count |

Document exact field names, units including snow depth and lunar fraction, ranges, nullable states and provenance against the implemented type. Never infer clear sky from darkness or dry ground from missing samples. Calm has no source bearing. Use only evidence available through the selected timestamp. The renderer gets no private coordinates, raw archive or external camera feed.

Specify mount, update, suspend and dispose behaviour. Load only when shown. Reject obsolete async completions and release timers, observers and resources. Missing packages or failures must leave instruments usable. Provide a deterministic local preview harness with cases for unknown inputs, calm, gusts, night, twilight, rain, possible snow, stale data and rapid replay. Verify a second minimal test renderer can be selected without changing analysis or page code. Document registration, asset paths, accessibility, licensing, fallbacks and performance checks. Test renderers are not additional production scenes.

## 16 · Release candidate

Automate local lint, types, tests, packaging, inventory checks, checksums and reproducibility. Record compatibility, changelog, license decisions, outstanding risks and evidence per artifact. A native package supported on one tested distribution does not establish support across its family. Keep untested combinations explicit. Review public documentation and art separately before public launch. No remote pushes or publication.

### 0.10.0a3 follow-up evidence

The maintainer review now has browser coverage for stable preview image identity and timeline/chart position at 390, 768, 1024 and 1440 px, month and channel permalinks, an unavailable link, climate reset during the April outage, and the optional Observations panorama. Wind labels use the matching wind speed or gust when published. Extended Almanac details include lunar events, twilight, phases and seasonal events. See [the API notes](current.md).

Continue with long labels and missing values across more languages, stationary chart controls during rapid input, motion design, first-year and entirely sparse comparison cases, physical devices, keyboard and screen-reader review. Concept imagery is still static and preview-only. Weather-driven rendering belongs to the scene cycle.

### 0.10.0a4 keyboard and browser review

The skip link moves focus to main without overwriting the current hash. The replay slider announces the station date, local time with offset, sensor and displayed value or unavailable state. The Climate grid names future and incomplete months separately. The automated keyboard path exercises Observations, Enter and ArrowLeft. It checks focus, route retention and the updated reading.

After building, use the local Playwright installation and run each engine separately because the screenshot filenames are shared. AgentLab exposes Playwright via NODE_PATH. The optional accessibility test loads a local audit library into the compiled file preview only.

```bash
export NODE_PATH=/usr/local/lib/node_modules
BROWSER=chromium bash scripts/browser.sh
BROWSER=firefox bash scripts/browser.sh
BROWSER=webkit bash scripts/browser.sh
npm install --prefix dist/audit --ignore-scripts --no-save axe-core@4.10.3
NODE_PATH="$PWD/dist/audit/node_modules:$NODE_PATH" node tests/accessibility.cjs
```

The Chromium audit covered 1280 px light and 390 px dark, reduced motion, six routes and Preferences. No violations in the selected WCAG 2.0 and 2.1 A/AA rules. Axe left contrast checks unresolved on each main route. Review chart colors, labels over art, keyboard-only operation and assistive technology on real devices. These results cannot establish conformance.

The PWA harness uses a real loopback server and a subdirectory scope. Firefox needs an explicit online event after Playwright restores networking in this test. Check automatic reconnect on real networks. Missing browser heap measurements are recorded as null.

### 0.10.0a5 interaction pass

Preferences → Appearance → Motion defaults to auto. The operating system's reduced-motion preference always wins. Choose Reduced on a kiosk to suppress decorative transitions even if the device has no motion setting. This preference is stored in this browser for this station path. Compact layout also removes the preview panorama. Manual replay and user-started media remain available.

View changes use a single short entrance. Chart emphasis runs on sensor, comparison or period changes. Seeking keeps values and graph geometry immediate. The inspection line snaps to a real sample, with missing readings shown as unavailable. The day marker follows the station archive interval ending at the selected timestamp, including the preceding day at midnight. There is no continuous decorative animation.
