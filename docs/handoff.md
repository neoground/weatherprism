# Current handoff · 0.30.0

The 0.29.1 maintenance patch fixed the rotating compass origin and added per-phase report timings. On AgentLab the median of three minute-record appends with extended astronomy fell from 0.308 to 0.179 seconds. The production three-minute cadence remains unconfirmed. See [update diagnostics](performance.md#diagnosing-delayed-updates) for the distinction between local generation, WeeWX scheduling, remote publication and browser polling.

0.30.0 keeps the last reported direction visible during calm intervals, makes live reading changes more visible and keeps polling on a fixed cadence. The scenery settles in brightness at full opacity. The startup indicator appears for JS clients while the app loads. The operator configuration includes more inline guidance. Reviewed the compass after a turn and during calm, scenery continuity, hemisphere and astronomy tests, the public HTML fallback and [package checksums](evidence/SHA256SUMS-0.30.0). Physical iOS and production cadence still need station-side observation. Next planned iteration is documentation and localization.

# Previous handoff · 0.29.0

Next is [0.30.0 scenery and performance review](roadmap.md). The documentation consolidation stays scheduled for 0.31.0.

- See [combined observations](conditions.md#combined-observations-and-noteworthy-days--0290), [live updates](current.md#following-new-reports--0290), [station text and links](station-settings.md#header-and-footer) and [finding observations](observation-discovery.md). No schema change or new historical read. On upgrade, check the fallback for translated public text, particularly stations with both English and unsuffixed values. Review preserved skin.conf to opt into {year} and translated destinations.
- Local [packages](evidence/SHA256SUMS-0.29.0) use SOURCE_DATE_EPOCH 1797687902. The release script passed 45 Python tests, JavaScript checks, WeeWX 5.6.0 SQLite report generation, ZIP installation and removal, timestamps and native payload comparison. Exercised the packaged inventory on a disposable SQLite database with identical bytes before and after. MariaDB instructions are manual.
- Chromium checks covered public pages, localization, unchanged refreshes, the minute fixture and scene continuity. A synthetic new report exercised the 355° to 5° turn, changed readings, plot, reduced motion and German fallback for missing French station text. A separate timeline seek confirmed the painting fade. Reviewed responsive screenshots at 390, 820 and 1440 pixels. No physical iOS or kiosk checks, native installation, remote tag or deployment this iteration.

# Previous handoff · 0.28.0

See [solar context and inspection](current.md#solar-context-and-inspection--0280) and the [agreed roadmap](roadmap.md). Next is 0.29.0 weather intelligence. Consolidate repository-wide documentation at 0.31.0. No data migration or new configuration is needed.

- The timeline and plot use existing solar samples. Chart comparison readouts show both readings. Archive summaries adapt to tablet and phone widths. Release the startup snapshot before measuring the main plot to prevent a sparkline on first load at a fixed width.
- Local [artifacts](evidence/SHA256SUMS-0.28.0) built with SOURCE_DATE_EPOCH 1797679719. The package script passed 43 Python tests, JavaScript checks, WeeWX 5.6.0 SQLite integration, ZIP lifecycle, native payload comparison and timestamps. No native installation, tag or remote release this iteration.
- Chromium previews at 1440, 820 and 390 CSS pixels included both themes. Browser, scene and accessibility checks passed during refinement. Rechecked the fixed-width startup, public station and minute fixture after the sizing fix. The minute test now explicitly uses British English for its millimetre assertions. Automated contrast checks still require manual review on some surfaces. Physical iOS and kiosk review remain with the maintainer.

# Previous handoff · 0.27.0

The [public station and release brief](next-iteration.md) is implemented locally. The incoming Aviation and automatic locale work is retained. The next maintainer checks are the first authorized GitHub tag run, real station motion at low winds, and iOS review of the profile and history feedback. Observatory, all-sky imagery, alerts and remote services remain separate. No tag, remote draft or production deployment was made.

- The [public settings](station-settings.md#public-page-and-optional-station-profile--0270) are optional. Inspect the English snapshot with JavaScript disabled, then change Preferences to check local copy. Enable the profile explicitly. The installed template stays in the skin. A generated public index follows current.json. No historical rebuild or schema migration is required.
- [Release procedure](packages.md#draft-workflow-and-installer-layout--0270) and [checksums](evidence/SHA256SUMS-0.27.0). Local SOURCE_DATE_EPOCH was 1797678523. Two builds matched. actionlint and mocked draft checks passed. The GitHub workflow itself was not run remotely. The release API must expose asset digests to reconcile existing files.
- 43 Python tests, Node checks, TypeScript/Vite, WeeWX 5.6 SQLite publication, ZIP installation and upgrade from 0.26.0, Debian and Fedora disposable upgrade, rollback and removal checks passed. Verified station settings and archive preservation. Existing public flat copies are left alone. Check the new nested paths before retiring old copies.
- Chromium checks covered JS-disabled and failed-data startup on fresh and upgraded fixture outputs, root and subdirectory URLs, the localized Station profile, slow history, failure and retry, replay recovery, service worker, offline, automatic locale and unit selection, and the standalone preview. Use `node tests/public.cjs` for screenshots. Physical devices, production hosting and live external cameras were outside these checks.
- `node tests/lake-breeze.cjs` exercises all five daylight appearances at 3.2 km/h sustained and 8 km/h gusts. In the first local comparison the mean absolute RGBA change over 700 ms on snowless winter water increased from 4.25 to 6.63 in Overview and 3.07 to 7.18 in the expanded view. This is a timing-dependent rendering check, not a physical wave measurement. Calm and solid pier samples stayed fixed in the separate lab test. Check the active motion preference and cached bundle if a station still appears static.

## Previous handoff · 0.26.0

### Original implementation brief

Start with the [public station and release brief](next-iteration.md). It covers tag-triggered **drafts only**, per-scene installer folders and a standalone MIT license, generated no-JS HTML and metadata, English fallback for localized operator copy, and an optional Station profile. Preserve the local Aviation and Auto defaults work if it is still uncommitted. Treat the airfield example as informational and leave Observatory follow-on work outside the skin. The sections below record shipped work and verification, not the status of the new brief.

## Shipped in 0.26.0

Reviewed all 45 masks and rendered variants. Adjusted open water near reeds and lily pads, canopy limits, puddles, lights and seasonal anchors. [Decorative wildlife](scene-authoring.md#decorative-wildlife) is on by default for animated scenes. Use Flower visitors, Fireflies and Feeder visit in the lab. Set scene_wildlife to false in the skin to omit them. No new asset requests or archive changes. Local review sheets are dist/season-review.jpg and dist/wildlife-review.jpg. [Package checksums](evidence/SHA256SUMS-0.26.0) use SOURCE_DATE_EPOCH=1797548010.

Verified 38 Python tests, Node checks, TypeScript/Vite, WeeWX 5.6.0 SQLite publication, ZIP lifecycle, native payload parity and timestamps. All 17 existing Chromium suites passed across individual runs. The browser test now checks the persistent canvas across painting swaps and the current zero-wind and ice wording. Use the virtualenv for sky-notes and dist/audit/node_modules for axe. Checked the wildlife switch both ways with simulated readings in a 390 px overview. Automated accessibility checks left contrast for manual review.

Next check motion, small silhouettes and edge masks on real station displays. No physical phone, other browser engine, prolonged kiosk or native installation retest this cycle.

## Previous handoff · 0.25.0

Robin’s Retreat now covers 45 paintings. See [season selection and calibration](scene-authoring.md#calibrating-leafy-scenes) and [local checksums](evidence/SHA256SUMS-0.25.0). Package timestamp 1797547255. No archive revision or schema change. To see the seasons, set hemisphere and the temperate profile. Defaults retain the winter fallback. The standalone preview embeds all the art. The installed skin fetches the selected painting and sprite on demand.

Verified 38 Python tests, Node checks including the station-local season boundary in both hemispheres, the production build, WeeWX 5.6.0 SQLite report and ZIP lifecycle, all 45 published files, matching native payloads and timestamps. Chromium exercised all variants in the app, mode restrictions, replay, the lab, water, view continuity, suspension and PWA recovery. Reviewed the 27 additions in the lab with gusts and in the app with varying precipitation. The local comparison sheet is dist/season-review.jpg. No physical phone, native install or long-running kiosk retest this cycle.

Next review the new paintings on station displays before optional wildlife. Keep an eye on leaf and water edges at high wind. The hand-traced masks approximate fine gaps in foliage and reeds. Private masters stay outside Git.

## Previous handoff · 0.24.0

Review the 18 winter scenes before extending to spring, summer and autumn. [Scene authoring](scene-authoring.md#animation-direction) covers RGB sky extraction, the distant plume, pier masks, temperature and phase rendering. Try Wet snow & rain and vary the temperature in automatic mode. The precipitation phase temperature is an internal scene input. No publication schema, historical identity or station configuration change. [Local checksums](evidence/SHA256SUMS-0.24.0) use SOURCE_DATE_EPOCH=1797540696.

The package workflow passed 38 Python tests, Node checks including mixed-phase weighting, TypeScript/Vite, WeeWX 5.6.0 SQLite report generation, ZIP installation and removal, package timestamps and payload comparison. Chromium checks covered all winter variants, motion limits, asset loading, the lab, the overview and expanded perch, suspension and static mode. After refining the nearest pier edge, rechecked all six lake variants in the lab and reran the lake test against the final build. Wind moved open water and all three sampled reflections without altering the sampled deck and solid post. Smoke and sky changed in all six meadow variants. Physical phones, native package installation and extended kiosk performance were outside this pass.

Rendered motion is illustrative. Protected sky margins retain some original texture. Finite source detail may repeat. The tint and mixed particle balance are visual choices. No new seasonal assets or optional wildlife were introduced.

## Previous handoff · 0.23.0

This release refines motion in the 18 existing winter paintings. [Scene authoring](scene-authoring.md#animation-direction) covers gust propagation, projected wind, vegetation, wave sampling, sky and fog. Run `npm run lab` and compare Still water, Gust fronts, Valley mist and Moonlight. The lab remains development-only. No API, station setting, historical identity or artwork inventory change. Local [package checksums](evidence/SHA256SUMS-0.23.0) use SOURCE_DATE_EPOCH=1797539534.

The package workflow passed 38 Python tests, Node checks, TypeScript/Vite, WeeWX 5.6.0 SQLite report generation, ZIP installation and removal, package payload and timestamp verification. Chromium review covered the two winter sets, three locations, three lighting states, replay and both display sizes. Reduced motion and offscreen suspension remain supported. Native installation and physical device performance were outside this pass. No remote publication.

Review on station devices before extending the seasonal sets. Motion remains illustrative. The paintings retain fixed fine cloud detail. Vegetation uses local displacement, so branches are not separately articulated. Fog is a visual approximation of possible fog. The canvas targets 24 fps and can run slower on constrained devices. The lake lab measured about 19–20 fps for clear day and moonlight on AgentLab in one standalone run. This is a local sample, not a hardware requirement.

## Previous handoff · 0.22.0

Start at the [documentation source index](guide.md). This release includes the six interface packs, deployment guidance, a visitor walkthrough, generated sensor tables and [current benchmarks](performance.md). No schema, archive identity or default permission change. Regenerate the table with `python scripts/sensor_reference.py` after registry changes. Local [package checksums](evidence/SHA256SUMS-0.22.0) use SOURCE_DATE_EPOCH=1797538716.

The package workflow passed 38 Python tests, Node checks, TypeScript/Vite, WeeWX 5.6.0 SQLite report generation, ZIP installation and removal, archive preservation, package payload and timestamp verification. Chromium locale, minute replay and repeated refresh checks passed. The local API example ran against the modular preview. Native upgrades, MariaDB and physical devices were outside this iteration. No remote publication.

Next, follow the [roadmap](roadmap.md) for a separate scenery cycle. Refine motion in the existing winter sets before proceeding to the other seasons. Review localized presentation during 1.0 polish. Old handoffs below preserve historical decisions and commands.

## Previous handoff · 0.21.0

Local [release checksums](evidence/SHA256SUMS-0.21.0). See [minute update results and troubleshooting](performance.md). No aggregate identity change from 0.20.0. Tested disposable SQLite appends with and without astronomy, package workflow and Chromium polling across a delayed publication. Production timing and native upgrades were not tested. No publication. Documentation consolidation moves to 0.22.0.

## Previous handoff · 0.20.0

Local [release checksums](evidence/SHA256SUMS-0.20.0). Allow one longer report for the [historical rebuild](current.md). Review optional fields in [climate](climate.md). [Postcards](conditions.md) now follow three-hour slots while reacting to changing conditions. Next up is documentation and performance in 0.21.0.

Passed 37 Python tests, Node checks, TypeScript/Vite, WeeWX 5.6.0 SQLite report and extension lifecycle, package payload and checksum verification. Reviewed Chromium desktop and phone-width climate captures, exercised the climate workflow and checked fog to rain to fog selection. No physical device or native installation retest. Local only.

## Previous handoff · 0.19.0

Local [release checksums](evidence/SHA256SUMS-0.19.0). See [weather intelligence](conditions.md), [data contract](current.md), [weather_tips](station-settings.md) and [agreed backlog](roadmap.md). Regenerate the report to publish the calendar and comparison fields. Next iteration is 0.20.0.

Passed package workflow, 36 Python tests, Node checks, TypeScript/Vite, WeeWX fixture generation and extension lifecycle. Reviewed Chromium desktop and phone-width screenshots. Exercised daylight exploration and reset, stable rain postcard and configuration opt-out in the existing browser environment. The solar comparison is approximate. No physical device or native upgrades were exercised in this iteration. No publication.

## Previous handoff · 0.18.0

Local [release checksums](evidence/SHA256SUMS-0.18.0). Next iteration is 0.19.0 regardless of scope. See [current data](current.md) for astronomical season labels, local observing samples, nine shower windows and scientific limitations. Regenerate the station report after upgrading to supply the new optional fields.

Verified 34 Python tests, JavaScript checks, package workflow including WeeWX 5.6 SQLite lifecycle, Chromium countdown and mobile German layout, and WebKit mobile navigation. Compared London, Sydney and high-latitude fixtures. No production deployment, native upgrades or independent ephemeris validation.

## Previous handoff · 0.17.4

Local [release checksums](evidence/SHA256SUMS-0.17.4). Scene enlargement keeps the same perch. See [scene authoring](scene-authoring.md) for crop and fog handling and [conditions](conditions.md) for astronomy and gust emphasis.

Verified packaging, 32 Python tests, JS checks, WeeWX fixture lifecycle, Chromium sprite coordinates and zero-gust styling, and mobile WebKit controls. Inspected light and dark desktop astronomy, mobile astronomy and fog at all three locations. Native upgrades and physical iOS remain untested. No deployment.

## Previous handoff · 0.17.3

Local [release checksums](evidence/SHA256SUMS-0.17.3). Archive and climate recovery can renew an expired year reference during replay. See [climate](climate.md), [scenery](scene-authoring.md) and [briefing](conditions.md) for updated controls, effect timing and visual snow memory.

Package workflow, 32 Python tests, JavaScript checks, WeeWX fixture lifecycle, Chromium scene replay and 18 variants passed. Chromium and Playwright WebKit both recovered simulated retired year files in both views. WebKit mobile emulation passed the astronomy and select-focus checks in tests/mobile-replay.cjs. Physical iOS picker behavior and native package upgrades remain unverified. No deployment.

## Previous handoff · 0.17.2

Local [release checksums](evidence/SHA256SUMS-0.17.2). The wind input now follows the cursor independently of the scene anchor. Directional rain, quieter feeder movement, broad sky lighting and sharper foreground patches apply to both winter sets. See [scene authoring](scene-authoring.md) for limitations and [conditions](conditions.md) for noon navigation, replay speed, dry summaries and six-hour precipitation.

Passed packaging, 32 Python tests, JS checks, WeeWX fixture lifecycle, scene navigation, lake, lab and 18-variant Chromium checks. The browser closed during a concurrent run. The isolated rerun passed. Native upgrades and sustained kiosk performance remain unverified. No production changes.

## Previous handoff · 0.17.1

Local scenery patch with ambient motion at zero wind, swinging feeder, smoke displacement, layered cloud drift, stronger lake reflections and soft celestial halos. See [authoring](scene-authoring.md) and [checksums](evidence/SHA256SUMS-0.17.1).

Package checks and Chromium retreat, surfaces, lake and lab tests passed. Visual checks included cottage motion, halo clearance and lakeside reflections. Retest on the operator’s device after report regeneration and PWA reload. No production deployment or native upgrade test. The painted feeder patch needs separate calibration if the surrounding branches change.

## Previous handoff · 0.17.0

Local ZIP, DEB and RPM built with `bash scripts/packages.sh`. See [checksums](evidence/SHA256SUMS-0.17.0). Includes automatic rotation, longer artistic twilight, Robin flight, wind-driven lake reflections and nine snowy paintings. See [scene authoring](scene-authoring.md) for the development lab, snow selection and mapping. The 27 other paintings remain unprocessed. Masters stay outside Git.

Verified 32 Python tests, JS checks, WeeWX 5.6 SQLite extension lifecycle, package timestamps and payload parity. Chromium covered 18 variants, lab controls, visibility, static rendering and water movement with a stationary jetty. Reviewed snowy captures and windy lakeside. Native upgrades were not repeated. Review animation on low-power hardware and confirm artwork rights before public distribution.

## Previous handoff · 0.16.0

Robin’s Retreat is ready for snowless winter review. [Authoring and settings](scene-authoring.md) describe the three locations, nine illustrations, sprite derivation and shared Canvas renderer. Masters under reference/robins-retreat are ignored. Only derivatives ship. No detailed work on the other 36 paintings. Confirm rights for artwork and derived imagery before public distribution.

Build epoch 1797425449 matches [the local packages](evidence/SHA256SUMS-0.16.0). Linux package checks, Python and Node tests, SQLite and WeeWX ZIP lifecycle passed. Chromium tests/retreat.cjs covered nine lighting and weather combinations, two requested assets per active scene, reduced motion and preference ceilings. tests/surfaces.cjs sampled moving sky and water, an unchanged jetty patch and viewport suspension. Scene replay, locale, PWA and general browser tests passed. The general browser suite required an isolated rerun after the browser closed. Native upgrades, hardware kiosks and iOS were not retested.

Review the contact sheet in dist/retreat-review.jpg. Check moving edges at full size before expanding calibration. Protected sky and water polygons intentionally leave margins still. Fine tree silhouettes and hanging feeder stay fixed. Robin has no flight cycle. Lighting, wet surfaces, celestial placement and sky motion are illustrative. No physical visibility estimate, reconstructed sky or painted snow accumulation is implied. The 24 fps target is a cap, not a measured device guarantee.

## Previous handoff · 0.15.0

[Scene timing](scene-authoring.md#stable-scenery-during-replay) defaults to 30 minutes. Existing configurations inherit this value. The dashboard and expanded scene share the same retained renderer. The bundled art has solar shading and ambient light. The next renderer should use the hourly seed for optional variation and manage its own asset transitions. A short shower may be visible only in the precise instruments.

Verified the Linux build with 32 Python tests, Node checks, WeeWX disposable SQLite and ZIP lifecycle, package timestamps and inventory. [Digests](evidence/SHA256SUMS-0.15.0) use epoch 1797366274. Chromium passed browser and minute checks. Chromium and WebKit passed scene replay, rapid reversal, image retention and motion preference checks. Reviewed day and night screenshots. Native upgrades and physical kiosk performance were not retested. The synthetic preview enables animated mode. The installed default remains off.

## Previous handoff · 0.14.0

Open #scene-view on an enabled station or select the Overview illustration. [Scene authoring](scene-authoring.md) covers the host, timeZone, hemisphere and replay URLs. Review [wind and plot methods](conditions.md) and [optional gust direction](station-settings.md#gust-direction). No publication permissions changed. Regenerate after upgrade and close older app windows before checking the new shell.

Build epoch 1797364864 matches the [local digests](evidence/SHA256SUMS-0.14.0). Linux package checks, 32 Python tests, Node suites, WeeWX 5.6 SQLite and ZIP lifecycle passed. Chromium browser, locale, minute and PWA checks passed. Run tests/scene.cjs under Chromium and with BROWSER=webkit to check direct links, mobile reload and return to the same reading. Both engines passed. The one-minute test now waits for scroll events before hovering because scrolling dismisses a tooltip.

The installed app reserves the top safe area plus 10 CSS pixels. Confirm the translucent iOS status bar on a physical device. Linux WebKit cannot reproduce the iOS shell. Native package installation was not repeated for this UI build. The current illustration remains provisional and requires rights review before public distribution.

## Previous handoff · 0.13.0

This local build adds [live and archive recovery](current.md#browser-recovery-in-0130), stronger physical color scales, a larger desktop compass and [vector-derived icons](packages.md#application-icons-from-0130). Slider endpoint resumes live updates. Keep explicit historical links pinned. No station configuration or API migration is required. Regenerate after upgrade and close all open instances before checking the updated PWA.

Verified with scripts/packages.sh (32 Python tests, Node checks, WeeWX disposable station and extension lifecycle, package timestamps and payload checks), Chromium browser, PWA and minute suites. The browser test deliberately aborts the first year request and expects a second request. The PWA test injects a temporary 503 after focus and verifies automatic recovery. Reviewed desktop and mobile captures. Build epoch 1797324674 corresponds to [local checksums](evidence/SHA256SUMS-0.13.0).

The actual production failure was not observed directly. Verify long device suspension and launcher icon updates on physical devices. Native installation was not repeated for this frontend iteration. Artwork review and cross-browser qualification remain open.

## Previous handoff · 0.12.0

Local packages and preview rebuilt. See [settings](station-settings.md) for opt-in technical channels and scene configuration, [performance](performance.md) for the minute replay check and [climate](climate.md) for partial coverage. Existing reports can keep their publish list. Re-run the report after upgrade.

Verified on synthetic data with 32 Python tests, JavaScript checks, Chromium, WeeWX 5.6 SQLite and extension lifecycle. Disposable Debian upgrade from 0.11.1 preserved animated mode and published concept.webp and recorded telemetry. The Debian run preceded the final caption shortening. RPM was built and checked for payload parity. Its installation was not repeated this cycle. No production archive was inspected.

Before public distribution review concept artwork rights separately from the MIT code. The optional artwork has ambient motion only and lacks explicit offline precaching. Check real driver status meanings and representative station gaps before changing defaults. Full scene implementation and cross-browser release qualification remain open.

## Previous handoff · 0.11.1

Local maintenance build for [interval recovery](station-settings.md) and [package timestamps](packages.md). No station database changes or publication. The Debian upgrade from 0.11.0 passed in a disposable container. A separate minimal WeatherPrismReport configuration published a synthetic one-minute SQLite archive to /var/www/weatherprism, logged the overlapping row and preserved the following valid reading. The minimal image required a temporary syslog listener to inspect the warning. No access to the affected production records.

The package suite covered 31 Python tests, JS checks, WeeWX 5.6.0 report and ZIP lifecycle, native payload equivalence and embedded timestamps. Rebuilding with the first build epoch reproduced all three package digests. Native RPM installation was not repeated for this patch.

## Previous handoff · 0.11.0

This is a local engineering build. Use [numeric iteration versions](packages.md) from now on. No release authorization. The compiled preview is dist/WeatherPrism.html and the three [verified artifacts](evidence/SHA256SUMS-0.11.0) are in dist.

- Titles track the localized view and public station name. The hosted header includes the latest station-local observation time and refresh action. Footer copyright, two optional links and version disclosure are documented in [station settings](station-settings.md). The stable credits string and license download live under Credits.
- Overview keeps the preview at 16:9. The old Observations scene override is ignored. Both views use a clearer conditions explanation. Keep the scene contract focused on Overview.
- Five-minute publishing is opt-in. WeeWX scheduling, recent sample resolution and browser polling are separate controls. Daily historical extrema retain native resolution. Recheck previously published data when changing privacy settings.
- The [extended ephemeris](current.md) is in the preview and optional on real stations. Precise angles can disclose location. The solar-system snapshot appears only at its matching timestamp. The seven-day Sun and Moon series remains available in replay.
- Verified 31 Python tests, JS checks, TypeScript/Vite, WeeWX 5.6.0 with disposable SQLite, ZIP lifecycle, native payload equivalence and checksums. The one-minute integration fixture includes a missing minute and trailing partial period. WeeWX ReportTiming triggered at minutes 5 and 10 in a ten-minute check. Chromium main workflow and German locale passed. Inspected desktop, tablet and phone captures, including the final tablet inset. The earlier native OS lifecycle and cross-engine results have not been repeated for this version.
- Next continue the scene contract and the remaining manual browser and release qualification. No production station was modified.

## Previous handoff · 0.10.0a5

The iteration 14 pass adds an active station day, progress rail, chart probe, clearer period and instrument selection and short context changes. See [motion settings](roadmap.md). The static preview remains interim artwork. Local builds only.

WeatherPrism code uses MIT with Neoground as copyright holder. Keep third-party notices and check rights for reference imagery separately before publication. The [a5 builds](evidence/SHA256SUMS-a5) include the license texts. The local package script covered Python, JS, TypeScript, WeeWX, ZIP lifecycle and native payload agreement. Chromium smoke checks covered desktop light, phone dark, inspection, selection and saved reduced motion. The wider browser and installed native qualification below applies to a4. Physical kiosk performance remains unmeasured.

Next continue the scene component boundary and review the remaining interaction work. No release authorization.

## Previous handoff · 0.10.0a4

Work from main in the nested repository. The local alpha changed keyboard navigation and accessible descriptions without changing the report schema. See the [browser instructions](roadmap.md) and [package qualification](packages.md). No release authorization.

- Built the [three a4 artifacts](evidence/SHA256SUMS-a4). The package script passed 31 Python tests, JS checks, TypeScript/Vite, WeeWX 5.6.0 integration, weectl and matching native payload checks.
- Built both Dockerfiles and exercised a2 → a3 and a3 → a4 with disposable data in all three formats. Use the verified a2 ZIP identified in packages.md. Native tests included conflicts, configuration retention, rollback, service-account reports, published assets and database preservation. The a3 scheduled runner stopped early. Direct reads confirmed advancing timestamps in both containers. Both a4 scheduled tests exited successfully after two publications 60 seconds apart.
- Chromium keyboard and axe checks passed across the tested routes. Manually check contrast and assistive technology. The audit used light desktop and dark phone viewports.
- Chromium, Firefox and Playwright WebKit passed the main workflow, climate, localization, media, offline and refresh suites across individual runs. Each refresh check recorded 61 manifest requests, eight block requests and zero redundant workspace changes. Firefox used a simulated online event. WebKit on Linux leaves Safari and iOS unqualified.
- Mocked station tests block workers to keep fixture replacement deterministic. The WebKit media mock completed Cache.put but subsequent reads on the intercepted origin returned no entries. The media test now inspects the payload of a completed write. The separate loopback test verifies the persisted preferences after offline reload with a real service worker. Both passed on all three engines.
- Next prioritize long labels and zoom, sparse climate comparisons, motion with reduced-motion alternatives and manual accessibility checks. Keep the scene contract separate from final artwork. Native VM qualification and longer performance runs remain open.

## Previous handoff · 0.10.0a3

Continue from main in the nested WeatherPrism repository. Use the Linux setup below. No release authorization. The current [artifact checksums](evidence/SHA256SUMS-a3) cover the three local builds in dist. Older artifacts remain for upgrade comparisons.

## Replay, navigation and astronomy

- The preview keeps one image mounted across seeks. Briefing and context reserve space for changing text. Tested image identity and timeline/chart offsets across seven selections at four widths. Observations offers a saved Show concept art switch when the preview scene is permitted in Experience mode. [Panorama capture](evidence/replay-scene.png). No artwork ships to stations. The real weather-driven renderer is still pending.
- Archive and Climate use [shareable period and sensor hashes](climate.md). Reset explorer restores the latest year and default bases. Verified the April outage, March 2026 rain link in a fresh tab, reload, history navigation and invalid month recovery. Direction labels use localized compass points, with separate gust and speed checks.
- Expand Almanac for [lunar and twilight details](evidence/sky-events.png). [Schema 3 additions](current.md) are optional and astronomy remains opt-in. The selected time filters upcoming events. Verify the station time zone before use.
- Passed 31 Python tests, JavaScript checks, TypeScript/Vite, WeeWX 5.6.0 SQLite integration and ZIP CLI lifecycle. Two builds matched checksums. The native payload comparison passed after the extraction fix. Chromium overview, climate, locale and media suites passed. The combined browser process stopped after PWA output. PWA and refresh passed again separately with 61 polls, eight block fetches and zero redundant workspace changes. Native OS install and scheduled daemon tests below apply to a2 only.
- Follow the open [roadmap checks](roadmap.md) for broader layout, accessibility, chart motion and scene work. The longer term Linux and performance backlog below still applies.

---

# Linux handoff · 14 December 2026 · 0.10.0a2

Stopped at maintainer request for quota conservation. Local engineering alpha, no release authorization. The Git repository is **/home/sarah/Documents/ChatGPT/WeatherPrism/WeatherPrism**. The parent is a separate uncommitted seed directory. Continue on main from the local commits after verified Windows baseline 6cbc77a. Historical notes below and iteration reports reflect earlier states. The [roadmap](roadmap.md) is a plan. This status supersedes its earlier packaging assumptions.

## Resume on AgentLab

Debian 13.8 as sarah, Python 3.13.5, Node 26.15.0, npm 12.2.3, Docker 29.10.2, Compose 5.8.1, dpkg-deb 1.22.22 and RPM 4.20.1. Existing .venv and node_modules are ready. For a fresh checkout use the first three setup commands plus npm ci. The transferred Windows and npm locks remain intact. Playwright 1.66.0 is installed separately on this VM. The suites used its chromium channel, independent of the installed Debian Chromium 156.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements-linux313.lock
npm ci --ignore-scripts
bash scripts/packages.sh
NODE_PATH=/usr/local/lib/node_modules bash scripts/browser.sh
python -m http.server 8080 --bind 127.0.0.1 --directory dist/preview
```

## Verified locally

* The build, 29 Python tests, JavaScript scientific and translation checks, TypeScript, Vite, 53 WeeWX conversion comparisons and ZIP install/report/uninstall passed. A clean git archive with fresh dependencies produced the same ZIP, DEB and binary RPM as repeated local builds. Use only the three files named by dist/SHA256SUMS. Old Windows artifacts are still in dist. [Recorded checksums](evidence/SHA256SUMS).
* Both native containers passed installation, upgrade, rollback, conflict checks, preservation of operator overrides and archive hashes, service-user reports with a custom binding and output, removal and Debian purge. The old a1 DEB needed a corrected test build. Two distinct scheduled simulator intervals passed on each final package. A separate local HTTP smoke check served simulator output. See [exact packages, limitations and commands](packages.md). Disposable containers and temporary lab images were removed. Rebuild before resuming.
* Browser, climate lens, locale, media, PWA and refresh suites passed. Main workflow used loopback HTTP. Other suites include intercepted origins and standalone HTML. Reviewed [desktop](evidence/telemetry-1280.png) and [phone](evidence/telemetry-390.png) Station captures. Availability now respects replay, interior gaps and missing values. Constant readings are descriptive only. See [station settings](station-settings.md).
* [Performance results and raw data](performance.md) cover four SQLite profiles and a small MariaDB profile. Cached source units, bounded PyMySQL reads, streamed yearly output, eliminated repeat shell copies and avoided heartbeat-only redraws. [Schema 3](current.md) is unchanged. The example reader was executed against the preview. Keep activation explicit, preserve the allowlists and use a single writer.

## Next work and known limits

1. Confirm systemd restart, SELinux, repository tooling and deployed HTTP policy on independent native VMs. Fedora 44 used the EL9 upstream RPM after el44 returned 404. Minimal images lacked syslog. Check reinstall after residual configuration and old installer conflicts. Never test on live data. The new copy_once default requires a first-run report to refresh restored or upgraded assets.
2. Run a longer refresh soak, low-memory hardware tests and larger MariaDB cases. Current timings include VM contention. Hardware fault classification and precise per-channel upstream provenance cannot be inferred from archive numbers alone. Computed-only XTypes remain unsupported.
3. Reconcile remaining internal reference material before visual accessibility and scene work. Safari, physical devices, screen readers, remote GitHub Actions and publication remain unverified. Licensing and final art still require review. No push, upload or production station changes.

---

# Iterations 10 and 13 · Climate and packages · 14 December 2026

WeatherPrism 0.10.0a1. See [methods and archive contract](climate.md), [package and VM steps](packages.md), [station configuration](station-settings.md) and [previous checks](iteration-09.md). The [roadmap](roadmap.md) remains the backlog. This combined pass prioritizes climate exploration and basic packaging. Full integration qualification remains open.

## Local evidence

Windows, Node 26 and Python 3.14 with the isolated WeeWX runtime. Rebuild with `python scripts/release.py --formats zip deb rpm-source` after dependency setup. Then run `python -m unittest discover -s tests`, `npm test` and `python tests/wee_integration.py dist/weatherprism-0.10.0a1.zip`. For browser tests use the previous Playwright setup, INTERCEPT=1 and run browser.cjs, lens.cjs, locale.cjs, media.cjs and pwa.cjs under tests with Node.

- Passed 28 Python tests plus the JavaScript science, localization and climate checks. Includes calendar gap handling, 23/25-hour day weighting, leap dates, threshold boundaries, wind sector assignment and 30-year reference eligibility.
- Chrome passed the above suites with local fixtures. The lens test exercises the April 2024 outage, February leap day, degree base controls and archive drill-down. Captures in dist/lens-* cover 390, 768 and 1440 widths in both themes. These observations are synthetic.
- Installed the ZIP on a disposable WeeWX 5.6.0 SQLite station, regenerated, verified conversions and uninstalled. No live station touched.
- Verified DEB archive structure, control metadata and payload agreement with the RPM source tar. No installed Linux package tools here. WSL access was denied. Binary RPM, native package lifecycle, Linux CLI, systemd, GitHub Actions, MariaDB and upgrades remain untested. Do not equate archive checks with a successful OS installation. Licensing still pending.

Next use clean native VM snapshots. Confirm the full history rebuild cost, upgrade/rollback semantics and external publishing order. Derived-only XTypes, actual night-window indices, solar proxy estimates, provider-specific data and the final dynamic renderer remain outside this build. No change to public release authorization.
