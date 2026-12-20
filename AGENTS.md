# Working on WeatherPrism

Read [CONTRIBUTING.md](CONTRIBUTING.md), the [manual](docs/guide.md) and relevant chapters before editing. Keep changes focused and update the corresponding documentation and tests.

- WeeWX owns acquisition and storage. Use its binding and units. Generate a static site with no hosted runtime, mandatory external service or telemetry.
- Preserve explicit publication permissions, the seven-day raw window, immutable chunks, incremental daily summaries and atomic manifest replacement. Never test against real archives.
- Distinguish missing data, zero, estimates and measurements. Respect interval ends, station time, DST, circular bearings and coverage. Verify numeric changes with synthetic examples.
- Keep the Preact and Vite frontend lightweight. Use local Barlow, aligned numbers, semantic colors and purpose-built instruments. Show units, extrema and context. Check real screenshots on small and large layouts, both themes, keyboard and reduced motion. Keep six catalogs aligned.
- Keep scenery optional, local and independent of weather interpretation. Preserve the reference images. Exclude original masters and private data from commits.
- Run relevant tests and report what actually passed. See the [maintainer guide](docs/handoff.md) for packaging. Keep install.py canonical. Never push, tag, publish, deploy or change a production station without explicit authorization.
