<img src="frontend/prism.svg" width="72" height="72" align="right" alt="">

# WeatherPrism

**Weather in all its dimensions.**

WeatherPrism turns a [WeeWX](https://weewx.com/) station into a weather and climate website. See what’s happening outside, replay a passing shower, or ask how this month compares with years of observations from the same place.

WeeWX keeps recording the weather. WeatherPrism publishes a self-contained website from its archive: a browser app, illustrated scenes, and a versioned JSON feed. The site needs no application server, account, or cloud service. It is an independent open-source project by [Neoground](https://neoground.com/) and the successor to [NeoWX Material](https://github.com/neoground/neowx-material).

[Quick start](#quick-start) · [Try the preview](#try-it-without-a-station) · [Build from source](#build-from-source) · [Documentation](#documentation)

![WeatherPrism’s dark overview, with an illustrated winter scene, replay controls, and station measurements.](docs/evidence/weatherprism-overview.webp)

*The built-in Wetterau preview uses synthetic observations. Robin’s Retreat illustrates the weather; it is not a webcam or a reconstruction of the sky.*

## Explore a station

| View | What you can do |
| --- | --- |
| **Overview** | Read the latest instruments at a glance. Open **Weather in context** to see how measurements support signals like possible fog or recent rain. |
| **Observations** | Scrub through the recent week, inspect individual readings, compare wind and gusts, and share a link to a retained observation. |
| **Archive & Climate** | Explore rainfall calendars, wet and dry spells, seasonal profiles, and station records. Compare equivalent periods across years without treating missing readings as zero. |
| **Almanac** | With astronomy enabled, follow daylight, twilight, lunar phases, seasonal events, and observing opportunities in station time. |
| **Station** | Check data coverage, publication time, and telemetry the station has opted to publish. |

**Robin’s Retreat** is optional. Its cottage, meadow, and lakeside scenes respond to the selected observation. Open the illustration for a larger view, choose static art, or turn the scene off.

**Preferences** keep language, regional formatting, and units independent. The interface ships in English, German, French, Spanish, Portuguese, and Italian, with light and dark themes and a compact layout. On HTTPS or localhost, supported browsers can install the app and reopen cached recent observations after an online visit.

## Quick start

WeatherPrism is a **pre-1.0 engineering preview**. Use an existing [WeeWX 5.6.0](https://weewx.com/docs/5.6/) or newer installation; 5.6.0 is the tested baseline. Start on a simulator, disposable station, or parallel report.

**1. Download one installer** from the [latest published GitHub release](https://github.com/neoground/weatherprism/releases). If no artifacts are listed, [build from source](#build-from-source). Use the packaged assets, not GitHub’s automatically generated **Source code** downloads. If the release provides `SHA256SUMS`, check that your installer’s SHA-256 matches its entry.

**2. Install using the route that matches your WeeWX installation.** Replace `X.Y.Z` with the downloaded version and run just one of these commands:

| WeeWX installation | Command |
| --- | --- |
| Debian or Ubuntu, standard package layout | `sudo apt install ./weewx-weatherprism_X.Y.Z-1_all.deb` |
| RPM-based Linux, standard package layout | `sudo dnf install ./weewx-weatherprism-X.Y.Z-1.noarch.rpm` |
| Python virtual environment or custom layout | `weectl extension install ./weatherprism-X.Y.Z.zip` |

For the ZIP, run [`weectl extension`](https://weewx.com/docs/5.6/utilities/weectl-extension/) in your station’s WeeWX environment. The `weewx-weatherprism-*.tar.gz` produced by the RPM source build is an **RPM payload** with no WeeWX installer; do not pass it to `weectl`. See [supported layouts and upgrade notes](docs/packages.md).

**3. Configure and enable the report.** With native packages, merge the example from `/usr/share/doc/weewx-weatherprism/report.conf` into `weewx.conf`. The ZIP installer adds a disabled report for you. In either case, check the [data binding, time zone, output directory, and published fields](docs/configuration.md), then set `enable = true` in the WeatherPrism report.

**4. Generate and check the site.** Run `weectl report run WeatherPrism` in the station’s WeeWX environment, using the report name from your configuration if you changed it. Check `index.html`, `data/current.json`, and the files referenced by the manifest. Serve the generated directory over HTTPS. The web host does not need WeeWX, Python, or Node.

**Migrating from NeoWX Material?** Keep the old report and its output directory intact. Compare the new report against known observations before switching your public link. [Migration and rollback](docs/packages.md#upgrade-and-rollback) covers what does not transfer.

**Publishing privately?** Hiding a chart does not remove its data from JSON. Review the [sensor and history allowlists](docs/configuration.md#historical-publication), protect private sites at the web server, and check old files and caches after changing publication settings. Optional astronomy uses PyEphem and can disclose approximate station location.

## Try it without a station

[Build the preview](#build-from-source), then open `dist/WeatherPrism.html` in your browser. The single HTML file embeds a synthetic station from Germany’s Wetterau region and does not read a live station. Move the Overview slider through a shower. Then open Climate and select April 2024 to see how a three-day outage is represented.

To try installation as a web app or offline caching, serve the modular preview and visit [localhost:8080](http://127.0.0.1:8080/):

```sh
python -m http.server 8080 --bind 127.0.0.1 --directory dist/preview
```

## Build from source

The reference build environment on Linux uses **Python 3.13 and Node.js 26**. From a fresh checkout:

```sh
git clone https://github.com/neoground/weatherprism.git
cd weatherprism
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements-linux313.lock
npm ci --ignore-scripts
python scripts/build.py
```

This creates both preview forms and the **WeeWX extension ZIP** in `dist/`. The extension does not include the synthetic archive.

For **ZIP, DEB, and RPM packages with checksums**, install the [native packaging prerequisites](docs/packages.md#standalone-build), then run:

```sh
bash scripts/packages.sh
```

That script builds and verifies the packages. To choose a subset, use `python scripts/release.py --formats zip deb` or see the [package guide](docs/packages.md) for all formats, reproducible builds, and upgrade testing.

## Documentation

See the [complete guide](docs/guide.md) for deployment requirements, the observation reference and a walkthrough of replay and climate comparisons.

| If you want to… | Start here |
| --- | --- |
| Configure a report, add sensors, or control what goes public | [Station configuration](docs/configuration.md), [station settings](docs/station-settings.md), and [example profiles](examples/) |
| Choose units, languages, or translated sensor labels | [Language, numbers, and units](docs/localization.md) |
| Understand a chart, weather signal, or climate comparison | [Weather methods](docs/conditions.md) and [climate calculations](docs/climate.md) |
| Consume the JSON or understand how it is published | [Static data API and v3 reader contract](docs/current.md#reader-contract) |
| Enable, tune, or author a scene | [Robin’s Retreat and the scenery lab](docs/scene-authoring.md) |
| Build, upgrade, or troubleshoot an installation | [Packaging](docs/packages.md) and [performance and troubleshooting](docs/performance.md) |

## Development and contributions

The Python generator is in [`bin/user/weatherprism/`](bin/user/weatherprism/). The Preact and TypeScript/JavaScript app is in [`frontend/`](frontend/). [`fixtures/`](fixtures/) and [`tests/`](tests/) provide synthetic data and verification without using anyone’s station archive.

After the build, run:

```sh
npm test
python -m unittest discover -s tests -v
```

For browser checks and package verification, see the [maintainer handoff](docs/handoff.md) and [package workflow](.github/workflows/packages.yml). When [reporting an issue](https://github.com/neoground/weatherprism/issues), include your WeatherPrism and WeeWX versions, installation method, and a redacted reproducer. Keep private configuration and archives out of public reports.

**For contributors and coding agents:** Read [`AGENTS.md`](AGENTS.md) and the [product and engineering specs](spec/) before changing implementation. Use the [current handoff](docs/handoff.md) and the top of the [roadmap](docs/roadmap.md) to understand the live baseline and priorities. [`START.md`](START.md) and the [founding notes](docs/founding-readme.md) record the original brief, not an instruction to start over. Check the code and tests against historical notes, and use disposable fixtures for installation and data tests.

## License and scope

WeatherPrism code is [MIT licensed](LICENSE). Bundled dependencies retain their own licenses, listed in the built `NOTICES.txt`. [Visual references and concept artwork](reference/README.md) are outside the code license.

WeatherPrism is for observation and exploration. Estimates and illustrations are informational, not forecasts, official warnings, or aviation guidance.
