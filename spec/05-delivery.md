# Engineering quality, verification and release

## Research record and decisions

Maintain short dated notes with upstream sources, tested versions, actual API behavior and legacy ecosystem findings. Timebox exploration of old issues, PRs and forks: group recurring requests into underlying needs, decide incorporated/configurable/deferred, do not attempt to maintain the old skin as part of this project. Verify licensing before reuse and preserve required notices. Select a suitable open-source license compatible with dependencies and maintainer intent; if not explicitly established, propose a license and mark it pending maintainer approval before public release. Include third-party font, icon and asset notices and provenance, and flag generated artwork redistribution questions if applicable. Do not promise trademark clearance or claim verified institutional endorsements.

## Automated verification

Use deterministic Python unit tests, real WeeWX integration tests, frontend unit/component tests where useful, and browser end-to-end checks. Choose pragmatic tooling; no need to test every presentational wrapper. Build a disposable archive with known expected outcomes and real upstream schema/manager behavior. At minimum:

| Area | Acceptance evidence |
|---|---|
| Installation | Install packaged extension using supported WeeWX mechanism into a clean disposable environment; generate a real report and serve it without Node/Python on web host |
| Database | SQLite tested; MySQL/MariaDB tested if claimed supported; explicitly report if unavailable |
| Units | Mixed WeeWX unit systems, canonical values, visitor overrides, temperature differences, pressure and precipitation conversions |
| Time | Midnight boundary, leap day, DST gaps/repeats, different visitor timezone, irregular interval, rolling retention |
| Aggregation | Known min/max/time, duration-weighted means, totals, wind circular mean, calm handling, missing/partial coverage and derived type behavior |
| Analytics | Threshold days, record comparisons, dry/wet spells, climatology and heatmap fixtures; insufficient coverage behavior |
| Conditions | Rain, potential snow/fog, nighttime radiation, unavailable sensors, season/hemisphere, no future leakage in replay |
| Almanac | Known locations/dates, solar path and rise/set, optional dependency absent, polar edge cases |
| Privacy | Excluded sensors, metadata, diagnostics and credentials absent from every generated dataset including derived summaries where relevant |
| Publishing | Initial generation, incremental update, historical correction/rebuild, stale-file cleanup, empty archive, interrupted publication, schema mismatch |
| Browser | Overview, chart switching, time travel/playback/live return, archive navigation, climate, almanac, station, downloads, settings, deep links, reload and browser history |
| PWA | Subdirectory hosting, offline/stale state, service worker upgrade and cache lifecycle, normal HTTP fallback |
| Visual | Mobile (~390px), tablet portrait/landscape, desktop 1920x1080 and 2560x1440; light/dark, custom accent, English/German, sparse/dense sensor profiles |
| Accessibility | Keyboard navigation, focus, contrast, screen-reader labels, reduced motion, chart alternatives and tables |
| Scene | Current and historical conditions, day/night, seasonal variants, rain/snow/wind, unknown conditions, disable/static/hidden, responsive framing and playground; note artistic gaps |
| Upgrade | Existing configuration and custom assets preservation, migration from old skin alongside original, uninstall does not remove archive |

Do not claim all passed unless actually executed. Include exact commands, environment, key outcomes and failures. Verify numerical results against hand-calculated known fixtures and upstream references, not only snapshot tests. Use test data for destructive operations. Test browsers in a realistic static server rather than relying exclusively on Vite dev server.

## Performance budgets and profiling

Goals, not fixed contractual benchmarks: compressed initial core JS+CSS roughly 150 KB excluding lazy charts, fonts and illustration assets; lightweight initial current/metadata payload on order of 10 KB where feasible; incremental generation around 1–3 seconds on representative modest hardware for a typical station. Measure actual compressed/uncompressed sizes and timing; do not make unsupported hardware claims. Optimize for fast meaningful first render, not vanity bundle numbers. Lazy load heavy charts, archives and scenery; avoid downloading years of history on overview. Limit concurrent fetches, animation cost, chart lifecycle leaks and persistent memory growth. Test long-running display mode, hidden tab behavior and repeated time-machine scrubbing.

Benchmark initial and subsequent reports with realistic multi-year/multi-decade archives, compare query counts, CPU/wall time, memory and generated output size. Document fixture size, host, backend and configuration. Prefer efficient batching and cached historical aggregates. Investigate excessive runtime before release; report tradeoffs if targets missed. Bound cache retention and data files. Static host requires zero server computation beyond ordinary file serving.

## Documentation and migration

Deliver concise, beautiful public README with real screenshots, product capabilities, requirements, quick start, upgrade path, documentation links, contribution/license notes and attribution. Explain this is observation software, not certified safety-critical guidance. Provide:

- Installation and uninstallation for verified WeeWX versions, build/release instructions, minimal and advanced config examples, local serving and FTP/rsync publishing.
- Migration guide from NeoWX Material: install alongside, retain existing DB, configure output path, map relevant branding/units/sensors/panels, verify new report, switch when ready; rollback without destructive migration. Document unsupported legacy options and known differences. No automatic edits to old skin without permission.
- Configuration reference: publication vs visibility, custom observations, dashboard presets, units, station timezone, localization, themes/CSS variables, logos/fonts, scene modes, optional external panels, technical telemetry.
- JSON API version/schema, endpoint inventory, canonical units, timestamps and interval semantics, example clients, coverage/nulls, static CORS examples for common servers, authentication distinction, data licensing, download/export instructions, cache guidance and retention. Document breaking-change policy.
- Meteorological methodology and uncertainty, thresholds, aggregation, data quality, almanac fallback, climate comparisons and limitations.
- Developer guide: repository architecture, fixtures, component playground, tests, adding sensor/visualization/translation/analytics/scene implementation, packaging and debugging. Keep contribution workflow easy for humans and agents.
- Maintenance: rebuild/correction, troubleshooting stale data, upgrade compatibility, safe cleanup, diagnostics and security/privacy considerations.

Optional reference station configurations can show home, education, wind-focused or technical use without creating separate product variants. Public demo uses explicit synthetic fixtures and no mandatory backend. Showcase submissions opt-in only, future work; no telemetry or tracking. Historical institutional adoption may support later case studies, but keep evidence and claims separate from the software and verify before publication.

## Release engineering

Create deterministic build steps and a standard WeeWX extension release archive including compiled frontend, generator, skin config, local assets, required metadata and license notices. No dev dependencies or giant unneeded fixture archives in the installed extension. Lock dependencies and document Node/Python/WeeWX versions. Provide CI for lint/typecheck/tests/build/package and useful release checks; locally verify commands, never claim remote CI ran if not. Build artifact should install without npm or frontend compilation on station. Provide versioning and changelog, schema compatibility policy, upgrade-safe configuration and clean uninstall. Do not publish or push. No automatic changes to old repository.

## Maintainer handoff

Return the full source and local release artifact, instructions to reproduce, verified screenshots, test report and performance report, short architecture summary and decision log. Include a feature coverage matrix distinguishing implemented and verified, implemented but unverified, deferred, and unavailable due to tools/data. Call out art status (production vs interim), outstanding dependencies, license choices, compatibility gaps and any known defects. Prioritize a reliable polished application over false completeness. A scene placeholder must not block other capabilities, but is not evidence that the final four-location artistic experience is delivered. The founder retains publication and visual approval authority.
