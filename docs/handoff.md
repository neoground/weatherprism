# Maintainer handoff · 0.31.0

Start with the [manual](guide.md) and [remaining release work](roadmap.md). The [checksums](evidence/SHA256SUMS-0.31.0) identify local ZIP, DEB and RPM builds with SOURCE_DATE_EPOCH=1797697263. See [package builds](packages.md) for reproduction and upgrades.

The release script passed 46 Python tests, JavaScript checks, WeeWX 5.6.0 SQLite report generation, ZIP lifecycle, native payload parity and timestamp checks. Chromium covered localized navigation, units, preferences, startup, retry and station profiles. English uses source strings. Each translated catalog has 721 messages with matching named placeholders. Native speaker review and physical device checks are separate from automated coverage.

The [performance chapter](performance.md) records the current minute benchmark and production troubleshooting steps. The reported three-minute publication cadence still needs station-side evidence. The 1.0 decision belongs to the maintainer after candidate review.
