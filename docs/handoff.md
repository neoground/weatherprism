# Maintainer handoff · 0.32.0

Start with the [manual](guide.md) and [remaining release work](roadmap.md). The [checksums](evidence/SHA256SUMS-0.32.0) identify local ZIP, DEB and RPM builds with SOURCE_DATE_EPOCH=1797700832. See [package builds](packages.md) for reproduction and upgrades.

Climate now distinguishes recorded rain from complete-day records. The briefing fills quiet periods with measured context. The almanac separates typical shower dates from local viewing times and rotates eligible planets. Meteor maxima remain approximate. The new wind_motion switch defaults to true. Summer wildlife and the Cottage daytime vegetation and sky regions were revised.

Local checks covered 46 Python tests, JavaScript checks, WeeWX SQLite integration, ZIP lifecycle, native payload parity, timestamps, a second matching build and draft inventory validation. The workflow passed actionlint. No hosted Actions run, tag or publication was performed. Chromium checks covered locale navigation, public station profiles, local sky dates and the scenery lab. Visual samples included French climate totals, the compass and summer Cottage by day and night. Native-speaker review and physical device testing are outside these checks.

The maintainer reports successful installations and accessibility checks. Keep [update diagnostics](performance.md#diagnosing-delayed-updates) available if slow publication returns.
